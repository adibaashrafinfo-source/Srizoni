export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { isWallet, referenceRule, senderRule } from "@/lib/payment";

const bodySchema = z.object({ reference: referenceRule, sender: senderRule });

// POST /api/orders/[id]/payment { reference, sender }
// The customer tells us how they paid a bKash/Nagad order. An admin matches it against the wallet statement;
// this never verifies anything by itself.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to update your order." }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payment details" }, { status: 400 });

  // 404 for someone else's order, the same as for one that does not exist.
  const order = await db.order.findFirst({ where: { id: Number(params.id) || -1, userId: session.user.id }, select: { id: true, status: true, paymentMethod: true, paymentStatus: true } });
  if (!order) return NextResponse.json({ error: "That order does not exist." }, { status: 404 });
  if (!isWallet(order.paymentMethod)) return NextResponse.json({ error: "Cash on delivery orders are paid when they arrive." }, { status: 400 });
  if (order.status === "cancelled") return NextResponse.json({ error: "This order was cancelled." }, { status: 409 });
  if (order.paymentStatus !== "pending" && order.paymentStatus !== "failed") return NextResponse.json({ error: "This payment is already confirmed." }, { status: 409 });
  if (await db.order.findFirst({ where: { paymentReference: parsed.data.reference, id: { not: order.id }, status: { not: "cancelled" } }, select: { id: true } })) {
    return NextResponse.json({ error: "That transaction ID is already used on another order. Check the ID in your payment message." }, { status: 409 });
  }
  const res = await db.order.updateMany({ where: { id: order.id, paymentStatus: order.paymentStatus, status: { not: "cancelled" } }, data: { paymentReference: parsed.data.reference, paymentSender: parsed.data.sender, paymentStatus: "pending" } });
  if (res.count === 0) return NextResponse.json({ error: "This order just changed. Reload and try again." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
