import { feePerStore } from "@/lib/delivery";

/**
 * Courier rules that do not touch the network or the database (so they are
 * easy to test): which parcels an order splits into, how much cash each rider
 * collects, who may be booked when, and how the courier's wording maps onto
 * ours.
 *
 * Every store ships its own parcel (src/lib/delivery.ts), so one order becomes
 * one booking per store.
 */

export const BOOKING_STATUSES = ["pending", "failed", "booked", "delivered", "returned", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** A "pending" booking older than this is treated as abandoned (the server died mid-call) and may be tried again. */
export const STALE_PENDING_MS = 2 * 60_000;

export type ParcelLine = { vendorId: string; lineTotalMinor: number; shippingFeeMinor: number };

/**
 * Split `totalMinor` across `weights` in proportion, in whole paisa, so the
 * parts add up to exactly `totalMinor` (largest remainder; ties go to the
 * earlier entry so the result is the same every time).
 */
export function allocate(totalMinor: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0) {
    // Nothing to weigh by: spread evenly.
    const base = Math.floor(totalMinor / weights.length);
    const out = weights.map(() => base);
    for (let i = 0; i < totalMinor - base * weights.length; i++) out[i] += 1;
    return out;
  }
  const parts = weights.map((w) => Math.floor((totalMinor * w) / sum));
  const rest = totalMinor - parts.reduce((a, b) => a + b, 0);
  const order = weights
    .map((w, i) => ({ i, frac: (totalMinor * w) % sum }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < rest; k++) parts[order[k].i] += 1;
  return parts;
}

export type Parcel = {
  vendorId: string;
  /** Sum of this store's line totals. */
  subtotalMinor: number;
  /** This store's share of the order's delivery fee. */
  deliveryMinor: number;
  /** This store's share of the coupon discount. */
  discountMinor: number;
  /** subtotal + delivery - discount: what the customer pays for this parcel. */
  payableMinor: number;
  /** What the rider collects: payable for unpaid cash-on-delivery, otherwise 0. */
  codMinor: number;
};

export type ParcelInput = {
  paymentMethod: "BKASH" | "NAGAD" | "COD";
  paymentStatus: "PENDING_VERIFICATION" | "VERIFIED" | "FAILED" | "REFUNDED";
  totalMinor: number;
  deliveryFeeMinor: number;
  discountMinor: number;
  lines: ParcelLine[];
};

/** Cash is collected at the door only for cash-on-delivery orders that are not yet marked paid. */
export function collectsCash(order: Pick<ParcelInput, "paymentMethod" | "paymentStatus">): boolean {
  return order.paymentMethod === "COD" && order.paymentStatus === "PENDING_VERIFICATION";
}

/**
 * The order's parcels, one per store, in the order stores first appear.
 *
 * Each store's delivery fee is rebuilt from its products (the same rule the
 * cart used). If the order's recorded fee does not match that (a product's fee
 * was edited since, or the free-delivery rule waived it), the recorded fee is
 * shared out by line value instead. Likewise the discount. The payable amounts
 * always add up to the order total; if they somehow would not, the total is
 * shared out by line value so riders never collect more or less than the
 * customer owes.
 */
export function parcelsForOrder(order: ParcelInput): Parcel[] {
  const subtotals = new Map<string, number>();
  for (const l of order.lines) subtotals.set(l.vendorId, (subtotals.get(l.vendorId) ?? 0) + l.lineTotalMinor);
  const vendorIds = [...subtotals.keys()];
  const weights = vendorIds.map((v) => subtotals.get(v) ?? 0);

  const derived = feePerStore(order.lines.map((l) => ({ vendorId: l.vendorId, shippingFeeMinor: l.shippingFeeMinor })));
  const derivedSum = [...derived.values()].reduce((a, b) => a + b, 0);
  const fees =
    order.deliveryFeeMinor === derivedSum
      ? vendorIds.map((v) => derived.get(v) ?? 0)
      : allocate(order.deliveryFeeMinor, weights);

  const discounts = allocate(order.discountMinor, weights);

  let payables = vendorIds.map((_, i) => weights[i] + fees[i] - discounts[i]);
  if (payables.reduce((a, b) => a + b, 0) !== order.totalMinor || payables.some((p) => p < 0)) {
    payables = allocate(order.totalMinor, weights);
  }

  const cash = collectsCash(order);
  return vendorIds.map((vendorId, i) => ({
    vendorId,
    subtotalMinor: weights[i],
    deliveryMinor: fees[i],
    discountMinor: discounts[i],
    payableMinor: payables[i],
    codMinor: cash ? payables[i] : 0,
  }));
}

/** Why a parcel cannot be booked for this order right now, or null if it can. */
export function bookingBlockedReason(order: {
  status: string;
  paymentMethod: string;
  paymentStatus: string;
}): string | null {
  if (order.status === "CANCELLED") return "This order is cancelled.";
  if (order.status === "DELIVERED") return "This order is already delivered.";
  if (order.status !== "PROCESSING" && order.status !== "SHIPPED") {
    return "Move the order to Processing before booking a courier.";
  }
  if (order.paymentMethod !== "COD" && order.paymentStatus !== "VERIFIED") {
    return "Verify the payment before booking a courier.";
  }
  return null;
}

/** 01XXXXXXXXX, or null if this is not a Bangladesh mobile number. Accepts +88 / 88 and spaces or dashes. */
export function normaliseBdMobile(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "").replace(/^\+/, "");
  const local = digits.startsWith("88") && digits.length === 13 ? digits.slice(2) : digits;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

/** The courier's address field: one line, no more than `max` characters (never cut, so nothing is silently lost). */
export function courierAddress(input: string, max = 250): { ok: true; value: string } | { ok: false; length: number } {
  const value = input.replace(/\s+/g, " ").trim();
  return value.length <= max ? { ok: true, value } : { ok: false, length: value.length };
}

/** Our status for a courier's status word. Unknown words stay "booked": the parcel exists but has not reached an end state. */
export function mapCourierStatus(raw: string): BookingStatus {
  const s = raw.toLowerCase();
  if (s.includes("return")) return "returned";
  if (s === "delivered" || s === "partial_delivered") return "delivered";
  if (s === "cancelled") return "cancelled";
  return "booked";
}

/** "partial_delivered" -> "Partial delivered", for showing the courier's own wording. */
export function humanCourierStatus(raw: string | null | undefined): string {
  if (!raw) return "";
  const t = raw.replace(/_/g, " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Bookings in these states mean a parcel exists, or may exist, at the courier. */
export const LIVE_BOOKING_STATUSES: BookingStatus[] = ["pending", "booked"];
