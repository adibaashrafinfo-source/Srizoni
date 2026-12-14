import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { restoreOrderStock } from "@/lib/orders";
import { emailForChange, fireOrderEmail } from "@/lib/order-email";
import { fireVendorEmails, vendorEmailForChange } from "@/lib/vendor-order-email";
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

  // A parcel that is with the courier (or being booked) cannot be recalled from
  // here, so cancelling the order underneath it would send goods for an order
  // that no longer exists. Cancel it with the courier, then "Release parcel".
  if (cancelling) {
    const live = await prisma.courierBooking.count({ where: { orderId: order.id, status: { in: ["pending", "booked"] } } });
    if (live > 0) {
      return NextResponse.json(
        { error: "A courier parcel is still booked for this order. Cancel it with the courier, press “Release parcel” on this page, then cancel the order." },
        { status: 409 },
      );
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Only applies if nobody changed the order since we read it.
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
        data: { status: next.status, paymentStatus: next.paymentStatus },
      });
      if (updated.count === 0) throw new OrderChanged();

      if (cancelling) await restoreOrderStock(tx, order);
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

  // The guarded update above succeeded for this caller only, so one change sends one email.
  const before = { status: order.status, paymentStatus: order.paymentStatus, paymentMethod: order.paymentMethod };
  const kind = emailForChange(before, next);
  if (kind) fireOrderEmail(order.id, kind);
  const storeKind = vendorEmailForChange(before, next);
  if (storeKind) fireVendorEmails(order.id, storeKind);
  return NextResponse.json({ ok: true, order: { id: order.id, ...next } });
}
