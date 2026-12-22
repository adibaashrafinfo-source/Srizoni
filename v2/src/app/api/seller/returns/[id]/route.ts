export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), returnRequired: z.boolean(), note: z.string().trim().max(500).optional() }),
  z.object({ action: z.literal("reject"), note: z.string().trim().min(10, "Tell the shopper why (at least 10 characters).").max(500) }),
  z.object({ action: z.literal("receive"), note: z.string().trim().max(500).optional() }),
]);

// POST /api/seller/returns/[id] { action } — the seller decides on a request for one of THEIR items.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const seller = await apiSeller();
  if (!seller) return NextResponse.json({ error: "Seller access required" }, { status: 403 });
  const limited = limit(req, "returnWrite", `seller-${seller.id}`);
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const a = parsed.data;

  const r = await db.returnRequest.findFirst({ where: { rma: params.id, sellerId: seller.id }, select: { id: true } });
  if (!r) return NextResponse.json({ error: "That return does not exist." }, { status: 404 });

  const move = async (from: string[], data: Record<string, unknown>, status: string, note: string | null) => {
    const ok = await db.$transaction(async (tx) => {
      const res = await tx.returnRequest.updateMany({ where: { id: r.id, sellerId: seller.id, status: { in: from as never[] } }, data: { ...data, status: status as never } });
      if (res.count === 0) return false;
      await tx.returnEvent.create({ data: { requestId: r.id, status: status as never, actor: "seller", note } });
      return true;
    });
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "This return just changed. Reload and try again." }, { status: 409 });
  };

  if (a.action === "approve") {
    // Refund without return: the seller does not need the item back, so the refund can be paid straight away.
    return a.returnRequired
      ? move(["requested"], { returnRequired: true, sellerNote: a.note ?? null }, "approved", a.note ?? "Approved: please send the item back")
      : move(["requested"], { returnRequired: false, sellerNote: a.note ?? null }, "received", a.note ?? "Approved: keep the item, refund on its way");
  }
  if (a.action === "reject") return move(["requested"], { sellerNote: a.note }, "rejected", a.note);
  return move(["shipped_back"], { sellerNote: a.note ?? undefined }, "received", a.note ?? "Item received");
}
