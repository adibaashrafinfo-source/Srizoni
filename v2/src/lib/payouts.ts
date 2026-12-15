import { db } from "@/lib/db";

export const PAYOUT_METHODS = ["bKash", "Nagad", "Bank transfer"] as const;

/** What the seller earns on one line, in whole paisa, using the commission rate frozen on the line. */
export function payableCents(totalPrice: unknown, commissionRate: unknown): number {
  const cents = Math.round(Number(totalPrice) * 100);
  const rate100 = Math.round(Number(commissionRate) * 100); // 12.50% -> 1250
  return cents - Math.round((cents * rate100) / 10000);
}

export const centsToMoney = (c: number) => c / 100;

/** Lines that can be paid out: delivered, not in a payout yet, and the money actually reached us (COD or confirmed wallet payment). */
export const eligibleWhere = (sellerId?: number) => ({
  ...(sellerId ? { sellerId } : {}),
  payoutId: null,
  order: { status: "delivered" as const, OR: [{ paymentMethod: "cod" as const }, { paymentStatus: "paid" as const }] },
});

export async function owedBySeller() {
  const rows = await db.orderItem.findMany({ where: eligibleWhere(), select: { id: true, sellerId: true, totalPrice: true, commissionRate: true } });
  const map = new Map<number, { cents: number; lines: number }>();
  for (const r of rows) {
    const cur = map.get(r.sellerId) ?? { cents: 0, lines: 0 };
    cur.cents += payableCents(r.totalPrice, r.commissionRate);
    cur.lines += 1;
    map.set(r.sellerId, cur);
  }
  return map;
}
