import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { ORDER_STATUSES, PAYMENT_STATUSES, checkOrderChange } from "@/lib/order-status";

// PATCH /api/admin/orders/[id]  { status?, paymentStatus? }
// Moves an order and/or its payment along the rules in src/lib/order-status.ts.
// Cancelling puts the stock back (product and option) and frees the coupon use.
const bodySchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  })
  .strict()
  .refine((b) => b.status !== undefined || b.paymentStatus !== undefined, {
    message: "Send a status, a paymentStatus, or both.",
  });

class OrderChanged extends Error {}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json(
      { error: "Preview mode has no database. Connect DATABASE_URL to manage orders." },
      { status: 409 },
    );
  }

  const body = await req.json().catch(() => null);
  if (body === null) {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      status: true,
      paymentStatus: true,
      paymentMethod: true,
      couponId: true,
      items: { select: { productId: true, variantId: true, quantity: true } },
    },
  });
  if (!order) {
    return NextResponse.json({ error: "That order does not exist." }, { status: 404 });
  }

  const result = checkOrderChange(
    { status: order.status, paymentStatus: order.paymentStatus, paymentMethod: order.paymentMethod },
    parsed.data,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  const { next } = result;
  const cancelling = next.status === "CANCELLED" && order.status !== "CANCELLED";

  try {
    await prisma.$transaction(async (tx) => {
      // Only applies if nobody changed the order since we read it.
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
        data: { status: next.status, paymentStatus: next.paymentStatus },
      });
      if (updated.count === 0) throw new OrderChanged();

      if (cancelling) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
          if (item.variantId) {
            // updateMany: the option may have been deleted since the sale.
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
        if (order.couponId) {
          await tx.coupon.updateMany({
            where: { id: order.couponId, usedCount: { gt: 0 } },
            data: { usedCount: { decrement: 1 } },
          });
        }
      }
    });
  } catch (error) {
    if (error instanceof OrderChanged) {
      return NextResponse.json(
        { error: "This order was changed by someone else. Reload the page and try again." },
        { status: 409 },
      );
    }
    throw error;
  }

  return NextResponse.json({ ok: true, order: { id: order.id, ...next } });
}
