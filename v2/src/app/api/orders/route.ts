export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { randomInt } from "crypto";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { applyPromo, shippingFor } from "@/lib/pricing";

const bodySchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(99), variantIds: z.array(z.number().int().positive()).max(5).optional() })).min(1).max(50),
  paymentMethod: z.enum(["bkash", "nagad", "card", "cod"]),
  promoCode: z.string().trim().max(50).optional(),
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

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to place your order" }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid order" }, { status: 400 });
  const { items, paymentMethod, promoCode, address } = parsed.data;
  const userId = session.user.id;

  try {
    const order = await db.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: items.map((i) => i.productId) }, isActive: true, seller: { status: "approved" } },
        include: { variants: true, seller: { select: { commissionRate: true } } },
      });
      const byId = new Map(products.map((p) => [p.id, p]));

      // Prices always come from the database — the cart in the browser is only a request.
      const lines = items.map((i) => {
        const p = byId.get(i.productId);
        if (!p) throw new CheckoutError("An item in your cart is no longer available");
        const chosen = (i.variantIds ?? []).map((vid) => {
          const v = p.variants.find((x) => x.id === vid);
          if (!v) throw new CheckoutError(`A selected option for "${p.title}" is no longer available`);
          return v;
        });
        const stock = chosen.length ? Math.min(p.stockQuantity, ...chosen.map((v) => v.stockQuantity)) : p.stockQuantity;
        if (stock < i.quantity) throw new CheckoutError(`Only ${Math.max(stock, 0)} left of "${p.title}"`);
        const unit = Number(p.price) + chosen.reduce((n, v) => n + Number(v.priceAdjustment), 0);
        return { p, chosen, quantity: i.quantity, unit };
      });

      const subtotal = Math.round(lines.reduce((n, l) => n + l.unit * l.quantity, 0) * 100) / 100;
      let discount = 0;
      let promoId: number | null = null;
      if (promoCode) {
        const promo = await tx.promoCode.findUnique({ where: { code: promoCode.toUpperCase() } });
        const r = applyPromo(promo, subtotal);
        if (!r.ok) throw new CheckoutError(r.error);
        discount = r.discount;
        promoId = promo!.id;
      }
      const shippingFee = shippingFor(subtotal);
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
          paymentStatus: "pending", // bKash/Nagad are verified manually by an admin; COD is paid on delivery
          shippingAddress: address,
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              sellerId: l.p.sellerId,
              variantId: l.chosen[0]?.id ?? null,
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
        for (const v of l.chosen) {
          await tx.productVariant.updateMany({ where: { id: v.id, stockQuantity: { gte: l.quantity } }, data: { stockQuantity: { decrement: l.quantity } } });
        }
      }
      if (promoId) await tx.promoCode.update({ where: { id: promoId }, data: { usedCount: { increment: 1 } } });
      return created;
    });
    return NextResponse.json({ orderNumber: order.orderNumber, total: Number(order.totalAmount) }, { status: 201 });
  } catch (e) {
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
