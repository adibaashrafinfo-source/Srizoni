export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { followOrderStatus } from "@/lib/shipments";
import { restoreHubStock } from "@/lib/hub-stock";
import { notifyOrder } from "@/lib/sms";
import { keyIds, lineKey } from "@/lib/variant-key";

const patchSchema = z
  .object({
    status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"]).optional(),
    paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
    // Live tracking: set when the parcel goes out, shown to the shopper on the order page.
    courier: z.string().trim().max(60).nullable().optional(),
    trackingNumber: z.string().trim().max(60).nullable().optional(),
    estimatedDelivery: z.string().datetime().nullable().optional(),
    note: z.string().trim().min(2).max(200).optional(), // a tracking update such as "Arrived at the Dhaka hub"
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), { message: "Nothing to update" });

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
    const { note, estimatedDelivery, ...rest } = parsed.data;
    const res = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: { ...rest, updatedAt: new Date(), ...(estimatedDelivery !== undefined ? { estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : null } : {}) } });
    if (res.count === 0) return false;
    // One history entry per change of status, and one per tracking note (a note on the current status when it did not change).
    const newStatus = parsed.data.status && parsed.data.status !== order.status ? parsed.data.status : null;
    if (newStatus || note) await tx.orderEvent.create({ data: { orderId: order.id, status: newStatus ?? order.status, note: note ?? null } });
    if (newStatus) await followOrderStatus(tx, order.id, newStatus);
    // Cancelling or returning an order puts its stock back (once: only when it was not already in that state).
    const releasing = (parsed.data.status === "cancelled" || parsed.data.status === "returned") && !closed;
    if (releasing) {
      await restoreHubStock(tx, order.id, "Admin");
      for (const i of order.items) {
        await tx.product.update({ where: { id: i.productId }, data: { stockQuantity: { increment: i.quantity }, soldCount: { decrement: i.quantity } } });
        await tx.productVariant.updateMany({ where: { id: { in: keyIds(lineKey(i)) } }, data: { stockQuantity: { increment: i.quantity } } });
      }
    }
    return true;
  });
  if (!done) return NextResponse.json({ error: "This order just changed. Reload and try again." }, { status: 409 });
  const now = parsed.data.status;
  if (now && now !== order.status) {
    if (now === "shipped") notifyOrder("dispatched", order.id, { courier: parsed.data.courier ?? order.courier, trackingNumber: parsed.data.trackingNumber ?? order.trackingNumber });
    else if (now === "delivered" || now === "cancelled") notifyOrder(now, order.id);
  }
  return NextResponse.json({ ok: true });
}
