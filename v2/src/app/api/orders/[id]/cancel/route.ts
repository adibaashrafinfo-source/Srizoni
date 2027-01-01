export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { keyIds, lineKey } from "@/lib/variant-key";

// POST /api/orders/[id]/cancel
// A customer can cancel their own order until it is packed (pending or confirmed). Stock goes back on the shelf.
// A paid order keeps paymentStatus "paid" so the team can see it needs a refund; they set it to "refunded".
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to manage your order." }, { status: 401 });
  const limited = limit(req, "orderCancel", String(session.user.id));
  if (limited) return limited;

  // 404 for someone else's order, the same as for one that does not exist.
  const order = await db.order.findFirst({ where: { id: Number(params.id) || -1, userId: session.user.id }, include: { items: true } });
  if (!order) return NextResponse.json({ error: "That order does not exist." }, { status: 404 });
  if (order.status === "cancelled") return NextResponse.json({ error: "This order is already cancelled." }, { status: 409 });
  if (order.status !== "pending" && order.status !== "confirmed") return NextResponse.json({ error: "This order is already being packed or shipped, so it cannot be cancelled here. Contact support." }, { status: 409 });

  const done = await db.$transaction(async (tx) => {
    // Guard on the status we read, so two taps (or an admin change at the same moment) cannot release stock twice.
    const res = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: { status: "cancelled" } });
    if (res.count === 0) return false;
    await tx.orderEvent.create({ data: { orderId: order.id, status: "cancelled" } });
    for (const i of order.items) {
      await tx.product.update({ where: { id: i.productId }, data: { stockQuantity: { increment: i.quantity }, soldCount: { decrement: i.quantity } } });
      await tx.productVariant.updateMany({ where: { id: { in: keyIds(lineKey(i)) } }, data: { stockQuantity: { increment: i.quantity } } });
    }
    return true;
  });
  if (!done) return NextResponse.json({ error: "This order just changed. Reload and try again." }, { status: 409 });
  return NextResponse.json({ ok: true, refund: order.paymentStatus === "paid" });
}
