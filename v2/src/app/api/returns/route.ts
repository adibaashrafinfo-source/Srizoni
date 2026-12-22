export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { REASONS, RETURN_WINDOW_DAYS, money2, returnDeadline, returnableQty, rmaNumber } from "@/lib/returns";

const bodySchema = z.object({
  orderItemId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  reason: z.enum(REASONS.map((r) => r.key) as [string, ...string[]]),
  resolution: z.enum(["refund", "replacement"]),
  details: z.string().trim().min(10, "Tell the seller what is wrong (at least 10 characters).").max(1000),
});

// POST /api/returns — a shopper asks to send part of a delivered order back. The request goes to that item's seller.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to request a return." }, { status: 401 });
  const userId = session.user.id;
  const limited = limit(req, "returnWrite", String(userId));
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, { status: 400 });
  const b = parsed.data;

  // 404 for someone else's item, the same as for one that does not exist.
  const item = await db.orderItem.findFirst({
    where: { id: b.orderItemId, order: { userId } },
    include: { order: { select: { status: true, updatedAt: true, events: { select: { status: true, createdAt: true } } } }, returns: { select: { quantity: true, status: true } } },
  });
  if (!item) return NextResponse.json({ error: "That item is not in your orders." }, { status: 404 });
  if (item.order.status !== "delivered") return NextResponse.json({ error: "You can return an item once it has been delivered." }, { status: 409 });
  if (returnDeadline(item.order).getTime() < Date.now()) return NextResponse.json({ error: `The ${RETURN_WINDOW_DAYS}-day return window for this item has ended.` }, { status: 409 });
  const left = returnableQty(item.quantity, item.returns);
  if (left === 0) return NextResponse.json({ error: "This item already has a return request." }, { status: 409 });
  if (b.quantity > left) return NextResponse.json({ error: `You can return up to ${left} of this item.` }, { status: 409 });

  const refundAmount = money2((Number(item.totalPrice) / item.quantity) * b.quantity);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const created = await db.returnRequest.create({
        data: {
          rma: rmaNumber(), orderItemId: item.id, userId, sellerId: item.sellerId, quantity: b.quantity, reason: b.reason as never, resolution: b.resolution, details: b.details, refundAmount,
          events: { create: { status: "requested", actor: "customer", note: b.details.slice(0, 200) } },
        },
        select: { rma: true },
      });
      return NextResponse.json({ rma: created.rma }, { status: 201 });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue; // RMA number collided: draw another
      throw e;
    }
  }
  return NextResponse.json({ error: "Please try again." }, { status: 503 });
}
