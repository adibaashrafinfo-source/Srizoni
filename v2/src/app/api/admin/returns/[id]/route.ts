export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), note: z.string().trim().min(5, "Add a short note for both sides.").max(500) }),
  z.object({ action: z.literal("uphold"), note: z.string().trim().min(5, "Add a short note for both sides.").max(500) }),
  z.object({ action: z.literal("refund"), reference: z.string().trim().min(4, "Enter the payment reference (bKash/Nagad TrxID or bank reference).").max(60) }),
]);

// POST /api/admin/returns/[id] { action } — Srizoni decides a disputed return and pays refunds.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const limited = limit(req, "returnWrite", `admin-${admin.id}`);
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const a = parsed.data;

  const r = await db.returnRequest.findUnique({ where: { rma: params.id }, select: { id: true, orderItem: { select: { payoutId: true } } } });
  if (!r) return NextResponse.json({ error: "That return does not exist." }, { status: 404 });

  const move = async (from: string[], data: Record<string, unknown>, status: string, note: string | null) => {
    const ok = await db.$transaction(async (tx) => {
      const res = await tx.returnRequest.updateMany({ where: { id: r.id, status: { in: from as never[] } }, data: { ...data, status: status as never } });
      if (res.count === 0) return false;
      await tx.returnEvent.create({ data: { requestId: r.id, status: status as never, actor: "admin", note } });
      return true;
    });
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "This return just changed. Reload and try again." }, { status: 409 });
  };

  if (a.action === "approve") return move(["escalated"], { adminNote: a.note, returnRequired: true }, "approved", a.note);
  if (a.action === "uphold") return move(["escalated"], { adminNote: a.note }, "closed", a.note);
  // The seller may already have been paid for this line; then the refund is taken off their next payout.
  return move(["received"], { refundReference: a.reference, recoverFromSeller: r.orderItem.payoutId !== null }, "refunded", `Refund sent · ${a.reference}`);
}
