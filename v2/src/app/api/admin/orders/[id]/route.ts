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
  const order = await db.order.findUnique({ where: { id: Number(params.id) }, include: { items: true } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: parsed.data });
    if (parsed.data.status && parsed.data.status !== order.status) await tx.orderEvent.create({ data: { orderId: order.id, status: parsed.data.status } });
    // Cancelling or returning an order puts its stock back (once: only when it was not already in that state).
    const releasing = (parsed.data.status === "cancelled" || parsed.data.status === "returned") && order.status !== "cancelled" && order.status !== "returned";
    if (releasing) {
      for (const i of order.items) {
        await tx.product.update({ where: { id: i.productId }, data: { stockQuantity: { increment: i.quantity }, soldCount: { decrement: i.quantity } } });
        if (i.variantId) await tx.productVariant.update({ where: { id: i.variantId }, data: { stockQuantity: { increment: i.quantity } } });
      }
    }
  });
  return NextResponse.json({ ok: true });
}
