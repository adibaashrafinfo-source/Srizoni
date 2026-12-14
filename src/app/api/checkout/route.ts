import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { approvedProductWhere } from "@/lib/products";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { CART_COOKIE, discountForSubtotal, findCartById } from "@/lib/cart";
import { fromMinor, toMinor } from "@/lib/money";
import { readDefaultCommission } from "@/lib/platform-settings";
import { deliveryFeeFor, loadFreeDeliveryOverMinor } from "@/lib/delivery";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { limit } from "@/lib/rate-limit";
import { fireOrderEmail } from "@/lib/order-email";
import { fireVendorEmails } from "@/lib/vendor-order-email";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";
import { COURIER_ADDRESS_MAX, courierAddress } from "@/lib/courier";

// Input shape adapted for Prompt 4: the buyer comes from the next-auth
// session (never the request body — that was spoofable) and the line items
// come from the cookie-backed Cart instead of a raw items array.
// The commission-splitting block below is unchanged.
const checkoutSchema = z.object({
  paymentMethod: z.enum(["BKASH", "NAGAD", "COD"]),
  shippingName: z.string().trim().min(2, "Enter your full name.").max(80, "Keep the name under 80 characters."),
  // Stored as 01XXXXXXXXX. A number the courier would refuse is turned away here,
  // while the customer is still on the page to fix it.
  shippingPhone: z
    .string()
    .trim()
    .max(30, BD_MOBILE_MESSAGE)
    .refine((v) => normaliseBdMobile(v) !== null, BD_MOBILE_MESSAGE)
    .transform((v) => normaliseBdMobile(v) as string),
  shippingAddress: z
    .string()
    .trim()
    .min(5, "Enter your full address.")
    .refine((v) => courierAddress(v).ok, `Keep the address under ${COURIER_ADDRESS_MAX} characters.`),
});

// DEFAULT_COMMISSION_PERCENT, or 10 when it is missing or not a number from 0 to 100
// (a bad value must never reach the commission maths as NaN).
const DEFAULT_COMMISSION = readDefaultCommission().pct;

// POST /api/checkout
// Core logic: ONE cart -> ONE order, but line items keep their own vendorId
// so each vendor only ever sees their own OrderItems, and each line item
// carries its own commission snapshot for payout accounting later.
export async function POST(req: NextRequest) {
  // Preview mode (no DATABASE_URL): nothing to write an order into.
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });

  const session = await getServerSession(authOptions);
  const customerId = (session?.user as { id?: string } | undefined)?.id;
  if (!customerId) {
    return NextResponse.json({ error: "You need to be signed in to place an order" }, { status: 401 });
  }
  const limited = limit(req, "checkout", customerId);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { paymentMethod, shippingName, shippingPhone, shippingAddress } = parsed.data;

  const cartId = req.cookies.get(CART_COOKIE)?.value;
  const cart = cartId ? await findCartById(cartId) : null;
  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  // Cart rows -> the same { productId, quantity } shape the original route took.
  const items = cart.items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }));

  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, ...approvedProductWhere },
    include: { vendor: true },
  });

  if (products.length !== new Set(productIds).size) {
    return NextResponse.json({ error: "One or more products are no longer available" }, { status: 409 });
  }

  const variantIds = items.flatMap((i) => (i.variantId ? [i.variantId] : []));
  const variants = variantIds.length
    ? await prisma.productVariant.findMany({ where: { id: { in: variantIds } } })
    : [];

  // stock check before touching the DB in a transaction. An option has its own
  // stock; a product with options must be bought as one of them.
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId)!;
    if (product.variantOptionName && !item.variantId) {
      return NextResponse.json({ error: `Choose a ${product.variantOptionName.toLowerCase()} for "${product.title}"` }, { status: 409 });
    }
    const variant = item.variantId ? variants.find((v) => v.id === item.variantId) : undefined;
    if (item.variantId && (!variant || variant.productId !== product.id)) {
      return NextResponse.json({ error: `An option of "${product.title}" is no longer available` }, { status: 409 });
    }
    const available = variant ? variant.stock : product.stock;
    if (available < item.quantity) {
      const what = variant ? `${product.title} (${product.variantOptionName}: ${variant.value})` : `"${product.title}"`;
      return NextResponse.json({ error: `${what} only has ${available} left` }, { status: 409 });
    }
  }

  let subtotal = 0;
  const lineItems = items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!;
    const unitPrice = Number(product.price);
    const lineTotal = unitPrice * item.quantity;
    const commissionPct = product.vendor.commissionPct
      ? Number(product.vendor.commissionPct)
      : DEFAULT_COMMISSION;
    const commissionAmt = Number((lineTotal * (commissionPct / 100)).toFixed(2));
    subtotal += lineTotal;
    const variant = item.variantId ? variants.find((v) => v.id === item.variantId) : undefined;
    return {
      productId: product.id,
      vendorId: product.vendorId,
      variantId: variant?.id ?? null,
      variantLabel: variant && product.variantOptionName ? `${product.variantOptionName}: ${variant.value}` : null,
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      commissionPct,
      commissionAmt,
      vendorPayable: Number((lineTotal - commissionAmt).toFixed(2)),
    };
  });

  // Coupon: platform-funded. It reduces the order total only — note that the
  // lineItems above are already built, so every vendorPayable and commission
  // snapshot is computed on the undiscounted lineTotal and stays untouched.
  const subtotalMinor = toMinor(subtotal);
  let discountMinor = 0;
  if (cart.coupon) {
    const check = discountForSubtotal(cart.coupon, subtotalMinor);
    if (!check.ok) {
      return NextResponse.json({ error: check.reason, field: "coupon" }, { status: 409 });
    }
    discountMinor = check.discountMinor;
  }
  const discount = fromMinor(discountMinor);

  // Delivery: same rule the cart and checkout pages show (src/lib/delivery.ts).
  // Platform-collected, so it is not part of any vendorPayable above.
  const deliveryFeeMinor = deliveryFeeFor(
    items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      return { vendorId: product.vendorId, shippingFeeMinor: toMinor(product.shippingFee) };
    }),
    subtotalMinor - discountMinor,
    await loadFreeDeliveryOverMinor(),
  );
  const deliveryFee = fromMinor(deliveryFeeMinor);
  const total = fromMinor(subtotalMinor - discountMinor + deliveryFeeMinor);

  const couponId = cart.coupon?.id ?? null;
  const couponCode = cart.coupon?.code ?? null;
  const couponLimit = cart.coupon?.usageLimit ?? null;

  const order = await prisma.$transaction(async (tx) => {
    // Claim one redemption atomically: the UPDATE only matches while the
    // coupon is still under its limit, so two simultaneous checkouts cannot
    // both take the last use.
    if (couponId && couponLimit !== null) {
      const claimed = await tx.coupon.updateMany({
        where: { id: couponId, usedCount: { lt: couponLimit } },
        data: { usedCount: { increment: 1 } },
      });
      if (claimed.count === 0) {
        throw new Error("COUPON_EXHAUSTED");
      }
    } else if (couponId) {
      await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });
    }

    const created = await tx.order.create({
      data: {
        customerId,
        paymentMethod,
        paymentStatus: paymentMethod === "COD" ? "PENDING_VERIFICATION" : "PENDING_VERIFICATION",
        shippingName,
        shippingPhone,
        shippingAddress,
        subtotal,
        deliveryFee,
        discount,
        couponId,
        couponCode,
        total,
        items: { create: lineItems },
      },
      include: { items: true },
    });

    // Decrement stock per option (when chosen) and per product. Each UPDATE only
    // matches while there is enough stock, so two checkouts cannot oversell.
    for (const item of items) {
      if (item.variantId) {
        const v = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (v.count === 0) throw new Error("STOCK_CHANGED");
      }
      const p = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (p.count === 0) throw new Error("STOCK_CHANGED");
    }

    // The cart has become this order — empty it so a refresh cannot re-submit.
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { couponId: null } });

    return created;
  }).catch((e: unknown) => {
    if (e instanceof Error && (e.message === "COUPON_EXHAUSTED" || e.message === "STOCK_CHANGED")) return e.message;
    throw e;
  });

  if (order === "STOCK_CHANGED") {
    return NextResponse.json(
      { error: "Stock changed while you were checking out. Review your cart and try again." },
      { status: 409 }
    );
  }
  if (order === "COUPON_EXHAUSTED") {
    return NextResponse.json(
      { error: "That coupon was just fully redeemed. Remove it to continue.", field: "coupon" },
      { status: 409 }
    );
  }

  // TODO: if paymentMethod is BKASH/NAGAD, kick off the merchant API flow here
  // and only flip paymentStatus to VERIFIED once their callback confirms it.
  // Until merchant API approval lands, admin verifies manually from /admin/orders.

  fireOrderEmail(order.id, "placed");
  fireVendorEmails(order.id, "new");
  return NextResponse.json({ orderId: order.id, total: order.total });
}
