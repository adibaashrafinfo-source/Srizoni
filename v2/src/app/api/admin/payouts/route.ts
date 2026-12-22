export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { centsToMoney, eligibleWhere, lineSelect, netPayableCents, sellerDebts } from "@/lib/payouts";

const bodySchema = z.object({ sellerId: z.number().int().positive() });

// POST /api/admin/payouts { sellerId } — batch every delivered, paid-for, not-yet-paid-out line of one seller.
export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a seller" }, { status: 400 });
  const { sellerId } = parsed.data;
  if (!(await db.seller.findUnique({ where: { id: sellerId }, select: { id: true } }))) return NextResponse.json({ error: "Seller not found" }, { status: 404 });

  const result = await db.$transaction(async (tx) => {
    const items = await tx.orderItem.findMany({ where: eligibleWhere(sellerId), select: lineSelect });
    if (items.length === 0) return null;
    // Refunds already paid to shoppers for lines this seller was paid for earlier come off this payout.
    const debts = await sellerDebts(sellerId);
    const cents = items.reduce((s, i) => s + netPayableCents(i), 0) - debts.cents;
    if (cents <= 0) return null;
    if (debts.ids.length) await tx.returnRequest.updateMany({ where: { id: { in: debts.ids }, recovered: false }, data: { recovered: true } });
    const payout = await tx.payout.create({ data: { sellerId, amount: centsToMoney(cents), status: "unpaid" } });
    // Claim only lines nobody else claimed since we read them; a double click cannot pay a line twice.
    const claimed = await tx.orderItem.updateMany({ where: { id: { in: items.map((i) => i.id) }, payoutId: null }, data: { payoutId: payout.id } });
    if (claimed.count !== items.length) throw new Error("RACE");
    return { id: payout.id, amount: centsToMoney(cents), lines: items.length };
  }).catch((e: unknown) => (e instanceof Error && e.message === "RACE" ? "RACE" : Promise.reject(e)));

  if (result === "RACE") return NextResponse.json({ error: "Orders changed while creating the payout. Try again." }, { status: 409 });
  if (!result) return NextResponse.json({ error: "Nothing to pay out for this seller yet." }, { status: 409 });
  return NextResponse.json(result, { status: 201 });
}
