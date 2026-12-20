export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

const patchSchema = z.object({ status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"]).optional(), paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional() }).refine((b) => b.status || b.paymentStatus, { message: "Nothing to update" });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const order = await db.order.findUnique({ where: { id: Number(params.id) || -1 }, include: { items: true } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const closed = order.status === "cancelled" || order.status === "returned";
  // A cancelled/returned order already gave its stock back; reopening it would let a second cancel release it again.
  if (closed && parsed.data.status && parsed.data.status !== order.status) return NextResponse.json({ error: "This order is already cancelled or returned and cannot be reopened." }, { status: 409 });

  const done = await db.$transaction(async (tx) => {
    // Guard on the status we read, so a customer cancel at the same moment cannot release stock twice.
    const res = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: parsed.data });
    if (res.count === 0) return false;
    if (parsed.data.status && parsed.data.status !== order.status) await tx.orderEvent.create({ data: { orderId: order.id, status: parsed.data.status } });
    // Cancelling or returning an order puts its stock back (once: only when it was not already in that state).
    const releasing = (parsed.data.status === "cancelled" || parsed.data.status === "returned") && !closed;
    if (releasing) {
      for (const i of order.items) {
        await tx.product.update({ where: { id: i.productId }, data: { stockQuantity: { increment: i.quantity }, soldCount: { decrement: i.quantity } } });
        if (i.variantId) await tx.productVariant.update({ where: { id: i.variantId }, data: { stockQuantity: { increment: i.quantity } } });
      }
    }
    return true;
  });
  if (!done) return NextResponse.json({ error: "This order just changed. Reload and try again." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
