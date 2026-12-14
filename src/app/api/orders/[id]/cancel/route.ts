import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { restoreOrderStock } from "@/lib/orders";
import { fireOrderEmail } from "@/lib/order-email";
import { fireVendorEmails } from "@/lib/vendor-order-email";

// POST /api/orders/[id]/cancel
// A customer may cancel their own order only while it is still waiting for
// payment and the payment has not been verified. After that, the order is in
// the store's hands and the customer contacts support. Stock goes back on sale.
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });

  const customerId = await getSessionUserId();
  if (!customerId) {
    return NextResponse.json({ error: "Sign in to update your order." }, { status: 401 });
  }

  const order = await prisma.order.findFirst({
    where: { id: params.id, customerId },
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      couponId: true,
      items: { select: { productId: true, variantId: true, quantity: true } },
    },
  });
  if (!order) return NextResponse.json({ error: "That order does not exist." }, { status: 404 });

  if (order.status === "CANCELLED") {
    return NextResponse.json({ error: "This order is already cancelled." }, { status: 409 });
  }
  if (order.status !== "PENDING_PAYMENT" || order.paymentStatus === "VERIFIED" || order.paymentStatus === "REFUNDED") {
    return NextResponse.json(
      { error: "This order can no longer be cancelled here. Contact support and give your order number." },
      { status: 409 },
    );
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    // Applies only if the order is still exactly as we read it (an admin may be verifying it right now).
    const updated = await tx.order.updateMany({
      where: { id: order.id, customerId, status: "PENDING_PAYMENT", paymentStatus: order.paymentStatus },
      data: { status: "CANCELLED" },
    });
    if (updated.count === 0) return false;
    await restoreOrderStock(tx, order);
    return true;
  });

  if (!cancelled) {
    return NextResponse.json({ error: "This order just changed and can no longer be cancelled here." }, { status: 409 });
  }
  fireOrderEmail(order.id, "cancelled");
  fireVendorEmails(order.id, "cancelled");
  return NextResponse.json({ ok: true });
}
