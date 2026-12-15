export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { PAYOUT_METHODS } from "@/lib/payouts";

const bodySchema = z.object({
  method: z.enum(PAYOUT_METHODS),
  reference: z.string().trim().min(3, "Enter the transaction or reference number of the transfer.").max(191),
});

// PATCH /api/admin/payouts/[id] { method, reference } — mark a payout as sent. The reference is the audit trail.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid payout details" }, { status: 400 });
  const id = Number(params.id) || -1;
  const res = await db.payout.updateMany({ where: { id, status: { not: "paid" } }, data: { status: "paid", method: parsed.data.method, reference: parsed.data.reference, paidAt: new Date() } });
  if (res.count === 0) {
    const exists = await db.payout.findUnique({ where: { id }, select: { id: true } });
    return NextResponse.json({ error: exists ? "This payout is already marked as paid." : "Payout not found" }, { status: exists ? 409 : 404 });
  }
  return NextResponse.json({ ok: true });
}
