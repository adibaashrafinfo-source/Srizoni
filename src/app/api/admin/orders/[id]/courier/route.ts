import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { fromMinor, toMinor } from "@/lib/money";
import {
  STALE_PENDING_MS,
  bookingBlockedReason,
  courierAddress,
  mapCourierStatus,
  normaliseBdMobile,
  parcelsForOrder,
} from "@/lib/courier";
import { createConsignment, fetchStatus, steadfastConfig, trackingUrlFor } from "@/lib/steadfast";

/**
 * POST /api/admin/orders/[id]/courier
 *   { action: "book", vendorId, phone? }   book one store's parcel with Steadfast
 *   { action: "refresh", vendorId }        ask the courier where the parcel is
 *   { action: "release", vendorId }        forget a parcel you cancelled with the courier, so it can be booked again
 *
 * One order has one parcel per store (src/lib/delivery.ts). The order's own
 * status is never changed here: moving it to Shipped or Delivered stays an
 * admin decision, because Delivered releases the store's payout.
 */
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("book"), vendorId: z.string().min(1), phone: z.string().max(30).optional() }).strict(),
  z.object({ action: z.literal("refresh"), vendorId: z.string().min(1) }).strict(),
  z.object({ action: z.literal("release"), vendorId: z.string().min(1) }).strict(),
]);

const NOT_SET_UP =
  "The courier is not set up yet. Add STEADFAST_API_KEY and STEADFAST_SECRET_KEY on the server, then try again.";

function fail(error: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status });
}

type Booking = NonNullable<Awaited<ReturnType<typeof prisma.courierBooking.findUnique>>>;

/** What the browser is allowed to see of a booking. */
function publicBooking(b: Booking) {
  return {
    vendorId: b.vendorId,
    status: b.status,
    courierStatus: b.courierStatus,
    trackingCode: b.trackingCode,
    trackingUrl: b.trackingUrl,
    codAmount: Number(b.codAmount),
    lastError: b.lastError,
    syncedAt: b.syncedAt,
  };
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return fail(denied.error, denied.status);
  }
  if (isDemoMode) return fail("Preview mode has no database. Connect DATABASE_URL to manage orders.", 409);

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Send { action: book | refresh | release, vendorId }.", 400);
  const body = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      total: true,
      deliveryFee: true,
      discount: true,
      shippingName: true,
      shippingPhone: true,
      shippingAddress: true,
      items: {
        select: {
          vendorId: true,
          quantity: true,
          lineTotal: true,
          product: { select: { title: true, shippingFee: true } },
          vendor: { select: { storeName: true } },
        },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!order) return fail("That order does not exist.", 404);
  const storeItems = order.items.filter((i) => i.vendorId === body.vendorId);
  if (storeItems.length === 0) return fail("That store has no items in this order.", 404);

  const existing = await prisma.courierBooking.findUnique({
    where: { orderId_vendorId: { orderId: order.id, vendorId: body.vendorId } },
  });

  // ---------------------------------------------------------------- refresh
  if (body.action === "refresh") {
    if (!existing || existing.status !== "booked" || !existing.consignmentId) {
      return fail("There is no booked parcel to check for this store.", 409);
    }
    const cfg = steadfastConfig();
    if (!cfg) return fail(NOT_SET_UP, 409);
    const result = await fetchStatus(cfg, existing.consignmentId);
    if (!result.ok) return fail(result.error, 502);
    const updated = await prisma.courierBooking.update({
      where: { id: existing.id },
      data: { courierStatus: result.status, status: mapCourierStatus(result.status), syncedAt: new Date(), lastError: null },
    });
    return NextResponse.json({ ok: true, booking: publicBooking(updated) });
  }

  // ---------------------------------------------------------------- release
  if (body.action === "release") {
    if (!existing) return fail("There is no parcel to release for this store.", 404);
    const stale = existing.status === "pending" && Date.now() - existing.updatedAt.getTime() >= STALE_PENDING_MS;
    if (!(existing.status === "booked" || existing.status === "failed" || stale)) {
      return fail(
        existing.status === "pending"
          ? "This parcel is being booked right now. Wait a minute and try again."
          : `A ${existing.status} parcel cannot be released.`,
        409,
      );
    }
    const res = await prisma.courierBooking.updateMany({
      where: { id: existing.id, status: existing.status },
      data: { status: "cancelled", courierStatus: "released", lastError: null, syncedAt: new Date() },
    });
    if (res.count === 0) return fail("This parcel just changed. Reload the page and try again.", 409);
    const after = await prisma.courierBooking.findUniqueOrThrow({ where: { id: existing.id } });
    return NextResponse.json({ ok: true, booking: publicBooking(after) });
  }

  // ------------------------------------------------------------------- book
  const blocked = bookingBlockedReason(order);
  if (blocked) return fail(blocked, 409);

  const cfg = steadfastConfig();
  if (!cfg) return fail(NOT_SET_UP, 409);

  const phone = normaliseBdMobile(body.phone ?? order.shippingPhone);
  if (!phone) {
    return fail(
      `"${(body.phone ?? order.shippingPhone).slice(0, 30)}" is not a Bangladesh mobile number (01XXXXXXXXX). Confirm the right number with the customer and enter it here.`,
      400,
      { field: "phone" },
    );
  }
  const address = courierAddress(order.shippingAddress);
  if (!address.ok) {
    return fail(`The delivery address is ${address.length} characters; the courier accepts at most 250.`, 400, { field: "address" });
  }

  const parcels = parcelsForOrder({
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalMinor: toMinor(order.total),
    deliveryFeeMinor: toMinor(order.deliveryFee),
    discountMinor: toMinor(order.discount),
    lines: order.items.map((i) => ({
      vendorId: i.vendorId,
      lineTotalMinor: toMinor(i.lineTotal),
      shippingFeeMinor: toMinor(i.product.shippingFee),
    })),
  });
  const parcel = parcels.find((p) => p.vendorId === body.vendorId);
  if (!parcel) return fail("That store has no items in this order.", 404);

  // Claim the parcel first. The (order, store) pair is unique, so two admins
  // pressing Book together cannot both reach the courier: one creates the row,
  // the other finds it. A row that failed, was cancelled, or has been "pending"
  // for minutes (the server died mid-call) can be claimed again.
  const codAmount = fromMinor(parcel.codMinor);
  let booking: Booking;
  let invoice: string;
  try {
    booking = await prisma.courierBooking.create({
      data: { orderId: order.id, vendorId: body.vendorId, provider: "steadfast", status: "pending", codAmount },
    });
    invoice = booking.id;
  } catch (err) {
    if (!(typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002")) throw err;
    const reclaim = await prisma.courierBooking.updateMany({
      where: {
        orderId: order.id,
        vendorId: body.vendorId,
        OR: [
          { status: { in: ["failed", "cancelled"] } },
          { status: "pending", updatedAt: { lt: new Date(Date.now() - STALE_PENDING_MS) } },
        ],
      },
      data: {
        status: "pending",
        lastError: null,
        codAmount,
        consignmentId: null,
        trackingCode: null,
        trackingUrl: null,
        courierStatus: null,
        syncedAt: null,
      },
    });
    if (reclaim.count === 0) {
      return fail("A parcel for this store is already booked, or is being booked right now.", 409);
    }
    booking = await prisma.courierBooking.findUniqueOrThrow({ where: { orderId_vendorId: { orderId: order.id, vendorId: body.vendorId } } });
    // A cancelled parcel's invoice number is used up at the courier; a failed or
    // stalled one keeps its number so the courier can refuse a true duplicate.
    invoice = existing?.status === "cancelled" ? `${booking.id}-${Date.now().toString(36)}` : booking.id;
  }

  const store = storeItems[0].vendor.storeName;
  const summary = storeItems.map((i) => `${i.product.title} x${i.quantity}`).join(", ");
  const result = await createConsignment(cfg, {
    invoice,
    name: order.shippingName.replace(/\s+/g, " ").trim().slice(0, 100),
    phone,
    address: address.value,
    codTaka: codAmount,
    note: `Order ${order.id.slice(-8)} from ${store}: ${summary}`.slice(0, 250),
  });

  if (!result.ok) {
    const message = result.uncertain
      ? `${result.error} The parcel may still have been created: check the Steadfast dashboard for invoice ${invoice} before booking again.`
      : result.error;
    await prisma.courierBooking.update({ where: { id: booking.id }, data: { status: "failed", lastError: message.slice(0, 255) } });
    return fail(message, 502, { uncertain: result.uncertain });
  }

  let saved: Booking;
  try {
    saved = await prisma.courierBooking.update({
      where: { id: booking.id },
      data: {
        status: mapCourierStatus(result.status),
        consignmentId: result.consignmentId,
        trackingCode: result.trackingCode || null,
        trackingUrl: trackingUrlFor(result.trackingCode),
        courierStatus: result.status,
        lastError: null,
        syncedAt: new Date(),
      },
    });
  } catch (err) {
    // The courier has the parcel but we could not record it. Say so loudly: the
    // booking stays "pending" and can only be retried after a couple of minutes,
    // with the same invoice number so the courier refuses a real duplicate.
    console.error("courier: parcel booked but not saved", { booking: booking.id, consignmentId: result.consignmentId, err });
    return fail(
      `The courier booked this parcel (consignment ${result.consignmentId}) but it could not be saved here. Do not book it again; contact the developer.`,
      500,
    );
  }
  return NextResponse.json({ ok: true, booking: publicBooking(saved) }, { status: 201 });
}
