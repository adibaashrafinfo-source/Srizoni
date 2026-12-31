import { db } from "@/lib/db";

export const PAYOUT_METHODS = ["bKash", "Nagad", "Bank transfer"] as const;

/** What the seller earns on one line, in whole paisa, using the commission rate frozen on the line. */
export function payableCents(totalPrice: unknown, commissionRate: unknown): number {
  const cents = Math.round(Number(totalPrice) * 100);
  const rate100 = Math.round(Number(commissionRate) * 100); // 12.50% -> 1250
  return cents - Math.round((cents * rate100) / 10000);
}

export const centsToMoney = (c: number) => c / 100;

/**
 * Lines that can be paid out: delivered, not in a payout yet, the money actually reached us (COD or confirmed wallet payment),
 * and no return still open on them (the money is held until the return is settled). A cash-on-delivery parcel the seller
 * sent with their own courier counts only once Srizoni has recorded receiving that cash.
 */
export const eligibleWhere = (sellerId?: number) => ({
  ...(sellerId ? { sellerId } : {}),
  payoutId: null,
  OR: [
    { shipmentId: null },
    { shipment: { is: { method: null } } },
    { shipment: { is: { method: "hub" as const } } },
    { shipment: { is: { cashReceivedAt: { not: null } } } },
    { order: { paymentMethod: { not: "cod" as const } } },
  ],
  order: { status: "delivered" as const, OR: [{ paymentMethod: "cod" as const }, { paymentStatus: "paid" as const }] },
  returns: { none: { status: { in: ["requested", "approved", "escalated", "shipped_back", "received"] as ("requested" | "approved" | "escalated" | "shipped_back" | "received")[] } } },
});

/** What to read with each eligible line so refunded returns can be taken off it. */
export const lineSelect = { id: true, sellerId: true, totalPrice: true, commissionRate: true, returns: { where: { status: "refunded" as const }, select: { refundAmount: true } } } as const;
type Line = { totalPrice: unknown; commissionRate: unknown; returns?: { refundAmount: unknown }[] };

/** The seller's share of one line after refunds: a refunded return reduces what the line earned. */
export function netPayableCents(l: Line): number {
  const refunded = (l.returns ?? []).reduce((n, r) => n + Number(r.refundAmount), 0);
  return payableCents(Math.max(0, Number(l.totalPrice) - refunded), l.commissionRate);
}

/** Refunds already paid out to shoppers for lines the seller was paid for earlier: taken off their next payout. */
export async function sellerDebts(sellerId: number) {
  const rows = await db.returnRequest.findMany({ where: { sellerId, status: "refunded", recoverFromSeller: true, recovered: false }, select: { id: true, refundAmount: true, orderItem: { select: { commissionRate: true } } } });
  return { ids: rows.map((r) => r.id), cents: rows.reduce((n, r) => n + payableCents(r.refundAmount, r.orderItem.commissionRate), 0) };
}

export async function owedBySeller() {
  const rows = await db.orderItem.findMany({ where: eligibleWhere(), select: lineSelect });
  const map = new Map<number, { cents: number; lines: number }>();
  for (const r of rows) {
    const cur = map.get(r.sellerId) ?? { cents: 0, lines: 0 };
    cur.cents += netPayableCents(r);
    cur.lines += 1;
    map.set(r.sellerId, cur);
  }
  // Refunds that were already paid to shoppers for lines this seller had been paid for come off what they are owed.
  for (const [sellerId, cur] of map) cur.cents -= (await sellerDebts(sellerId)).cents;
  return map;
}
