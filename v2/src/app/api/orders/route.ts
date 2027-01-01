export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { randomInt } from "crypto";
import { z } from "zod";
import { isDemo } from "@/lib/demo/mode";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { applyPromo, shippingFor } from "@/lib/pricing";
import { isWallet, referenceRule, senderRule } from "@/lib/payment";
import { limit } from "@/lib/rate-limit";
import { createShipments } from "@/lib/shipments";
import { variantKey } from "@/lib/variant-key";
import { notifyOrder } from "@/lib/sms";
import { isDhakaCity } from "@/lib/delivery";

const bodySchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(99), variantIds: z.array(z.number().int().positive()).max(5).optional() })).min(1).max(50),
  paymentMethod: z.enum(["bkash", "nagad", "cod"]), // no card gateway yet: a "card" order could never be paid or verified
  promoCode: z.string().trim().max(50).optional(),
  expectedSubtotal: z.number().min(0).max(100_000_000).optional(),
  // Required for bKash / Nagad (checked below), ignored for cash on delivery
  paymentSender: senderRule.optional(),
  paymentReference: referenceRule.optional(),
  address: z.object({
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number"),
    division: z.string().trim().min(2).max(60),
    district: z.string().trim().min(2).max(60),
    address: z.string().trim().min(5).max(300),
  }),
});

function orderNumber() {
  return `SRZ-${Date.now().toString(36).toUpperCase().slice(-5)}${randomInt(100, 999)}`;
}

class CheckoutError extends Error {}
class PriceChanged extends Error {
  constructor(public lines: { productId: number; variantIds: number[]; unit: number }[]) {
    super("Prices changed");
  }
}

export async function POST(req: Request) {
  if (isDemo) return NextResponse.json({ orderNumber: "SRZ-PREVIEW1" }, { status: 201 });
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to place your order" }, { status: 401 });
  const limited = limit(req, "checkout", String(session.user.id));
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid order" }, { status: 400 });
  const { items, paymentMethod, promoCode, address, expectedSubtotal } = parsed.data;
  const wallet = isWallet(paymentMethod);
  if (wallet && (!parsed.data.paymentReference || !parsed.data.paymentSender)) return NextResponse.json({ error: "Enter the number you paid from and the transaction ID." }, { status: 400 });
  const paymentSender = wallet ? parsed.data.paymentSender : undefined;
  const paymentReference = wallet ? parsed.data.paymentReference : undefined;
  if (paymentReference && (await db.order.findFirst({ where: { paymentReference, status: { not: "cancelled" } }, select: { id: true } }))) {
    return NextResponse.json({ error: "That transaction ID is already used on another order. Check the ID in your payment message." }, { status: 409 });
  }
  const userId = session.user.id;

  try {
    const order = await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: items.map((i) => i.productId) }, isActive: true, seller: { status: "approved" } },
        include: { variants: true, seller: { select: { commissionRate: true } } },
      });
      const byId = new Map(products.map((p) => [p.id, p]));
      const now = new Date();
      const deals = await tx.flashDeal.findMany({ where: { productId: { in: products.map((p) => p.id) }, isActive: true, startTime: { lte: now }, endTime: { gt: now } }, orderBy: { dealPrice: "asc" } });
      const dealByProduct = new Map<number, (typeof deals)[number]>();
      for (const d of deals) if (!dealByProduct.has(d.productId) && d.soldStock < d.totalStock) dealByProduct.set(d.productId, d);

      // Prices always come from the database — the cart in the browser is only a request.
      const lines = items.map((i) => {
        const p = byId.get(i.productId);
        if (!p) throw new CheckoutError("An item in your cart is no longer available");
        const chosen = (i.variantIds ?? []).map((vid) => {
          const v = p.variants.find((x) => x.id === vid);
          if (!v) throw new CheckoutError(`A selected option for "${p.title}" is no longer available`);
          return v;
        });
        // One option per type (one Color, one Size): repeated or same-type ids would stack price adjustments.
        if (new Set(chosen.map((v) => v.variantType)).size !== chosen.length) throw new CheckoutError(`Choose one option of each kind for "${p.title}"`);
        const stock = chosen.length ? Math.min(p.stockQuantity, ...chosen.map((v) => v.stockQuantity)) : p.stockQuantity;
        if (stock < i.quantity) throw new CheckoutError(`Only ${Math.max(stock, 0)} left of "${p.title}"`);
        // A live flash deal replaces the base price, but only while it has enough units left.
        const deal = dealByProduct.get(p.id);
        if (deal && deal.totalStock - deal.soldStock < i.quantity) throw new CheckoutError(`Only ${deal.totalStock - deal.soldStock} left at the deal price for "${p.title}"`);
        const base = deal ? Number(deal.dealPrice) : Number(p.price);
        const unit = base + chosen.reduce((n, v) => n + Number(v.priceAdjustment), 0);
        if (!(unit > 0)) throw new CheckoutError(`"${p.title}" cannot be ordered at this price. Please contact us.`);
        return { p, chosen, quantity: i.quantity, unit, deal };
      });
      const local = lines.find((l) => l.p.dhakaOnly);
      if (local && !isDhakaCity(address.division, address.district)) throw new CheckoutError(`"${local.p.title}" is delivered inside Dhaka city only. Use a Dhaka address or remove it from your cart.`);

      const subtotal = Math.round(lines.reduce((n, l) => n + l.unit * l.quantity, 0) * 100) / 100;
      if (expectedSubtotal !== undefined && Math.abs(expectedSubtotal - subtotal) > 0.01) {
        throw new PriceChanged(lines.map((l) => ({ productId: l.p.id, variantIds: l.chosen.map((v) => v.id), unit: l.unit })));
      }
      let discount = 0;
      let freeShipping = false;
      let promoId: number | null = null;
      let promoMaxUses: number | null = null;
      if (promoCode) {
        const promo = await tx.promoCode.findUnique({ where: { code: promoCode.toUpperCase() } });
        const r = applyPromo(promo, subtotal);
        if (!r.ok) throw new CheckoutError(r.error);
        discount = r.discount;
        freeShipping = r.freeShipping;
        promoId = promo!.id;
        promoMaxUses = promo!.maxUses;
      }
      const shippingFee = shippingFor(subtotal, freeShipping);
      const total = Math.max(0, subtotal - discount) + shippingFee;

      const created = await tx.order.create({
        data: {
          orderNumber: orderNumber(),
          userId,
          subtotal,
          shippingFee,
          discountAmount: discount,
          totalAmount: total,
          paymentMethod,
          paymentSender: paymentSender ?? null,
          paymentReference: paymentReference ?? null,
          paymentStatus: "pending", // bKash/Nagad are verified manually by an admin; COD is paid on delivery
          shippingAddress: address,
          events: { create: { status: "pending" } },
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              sellerId: l.p.sellerId,
              variantId: l.chosen[0]?.id ?? null,
              variantKey: variantKey(l.chosen.map((v) => v.id)),
              options: l.chosen.map((v) => v.variantValue).join(", ").slice(0, 255) || null,
              quantity: l.quantity,
              unitPrice: l.unit,
              totalPrice: Math.round(l.unit * l.quantity * 100) / 100,
              commissionRate: l.p.seller.commissionRate,
            })),
          },
        },
      });

      for (const l of lines) {
        // Conditional decrement: if another buyer took the stock meanwhile, 0 rows update and we roll back.
        const res = await tx.product.updateMany({ where: { id: l.p.id, stockQuantity: { gte: l.quantity } }, data: { stockQuantity: { decrement: l.quantity }, soldCount: { increment: l.quantity } } });
        if (res.count === 0) throw new CheckoutError(`"${l.p.title}" just sold out`);
        if (l.deal) {
          const d = await tx.flashDeal.updateMany({ where: { id: l.deal.id, soldStock: { lte: l.deal.totalStock - l.quantity } }, data: { soldStock: { increment: l.quantity } } });
          if (d.count === 0) throw new CheckoutError(`The deal on "${l.p.title}" just sold out`);
        }
        for (const v of l.chosen) {
          const vr = await tx.productVariant.updateMany({ where: { id: v.id, stockQuantity: { gte: l.quantity } }, data: { stockQuantity: { decrement: l.quantity } } });
          if (vr.count === 0) throw new CheckoutError(`"${l.p.title}" (${v.variantValue}) just sold out`);
        }
      }
      if (promoId) {
        // Conditional like the stock: two buyers racing for the last use of a limited code cannot both get it.
        const pr = await tx.promoCode.updateMany({ where: { id: promoId, OR: [{ maxUses: null }, { usedCount: { lt: promoMaxUses ?? 0 } }] }, data: { usedCount: { increment: 1 } } });
        if (pr.count === 0) throw new CheckoutError("This promo code is fully used");
      }
      await createShipments(tx, created.id); // one parcel per seller
      return created;
    });
    notifyOrder("placed", order.id);
    return NextResponse.json({ orderNumber: order.orderNumber, total: Number(order.totalAmount) }, { status: 201 });
  } catch (e) {
    if (e instanceof PriceChanged) return NextResponse.json({ error: "Some prices changed. Your cart was updated — please review the total.", code: "PRICE_CHANGED", lines: e.lines }, { status: 409 });
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: 409 });
    console.error("order failed", e);
    return NextResponse.json({ error: "Could not place the order. Please try again." }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const orders = await db.order.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, take: 50, include: { items: { include: { product: { select: { title: true, slug: true } } } } } });
  return NextResponse.json({
    orders: orders.map((o) => ({ orderNumber: o.orderNumber, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, total: Number(o.totalAmount), createdAt: o.createdAt.toISOString(), items: o.items.map((i) => ({ title: i.product.title, slug: i.product.slug, quantity: i.quantity, unitPrice: Number(i.unitPrice) })) })),
  });
}
