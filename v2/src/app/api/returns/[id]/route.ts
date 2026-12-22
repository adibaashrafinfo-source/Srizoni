export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("ship"), courier: z.string().trim().min(2, "Enter the courier name.").max(60), trackingNumber: z.string().trim().min(4, "Enter the tracking number.").max(60) }),
  z.object({ action: z.literal("escalate"), note: z.string().trim().min(10, "Tell us why you disagree (at least 10 characters).").max(500) }),
]);

// POST /api/returns/[id] { action } — what the shopper can do with their own request: cancel it, add the return tracking, or ask Srizoni to review a rejection.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to manage your return." }, { status: 401 });
  const limited = limit(req, "returnWrite", String(session.user.id));
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const a = parsed.data;

  // 404 for someone else's request, the same as for one that does not exist.
  const r = await db.returnRequest.findFirst({ where: { rma: params.id, userId: session.user.id }, select: { id: true, status: true, returnRequired: true } });
  if (!r) return NextResponse.json({ error: "That return does not exist." }, { status: 404 });

  const move = async (from: string[], data: Record<string, unknown>, status: string, note?: string) => {
    const ok = await db.$transaction(async (tx) => {
      const res = await tx.returnRequest.updateMany({ where: { id: r.id, status: { in: from as never[] } }, data: { ...data, status: status as never } });
      if (res.count === 0) return false;
      await tx.returnEvent.create({ data: { requestId: r.id, status: status as never, actor: "customer", note: note ?? null } });
      return true;
    });
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "This return just changed. Reload and try again." }, { status: 409 });
  };

  if (a.action === "cancel") return move(["requested", "approved"], {}, "closed", "Cancelled by the shopper");
  if (a.action === "ship") {
    if (!r.returnRequired) return NextResponse.json({ error: "The seller does not need the item back." }, { status: 409 });
    return move(["approved"], { returnCourier: a.courier, returnTracking: a.trackingNumber }, "shipped_back", `${a.courier} · ${a.trackingNumber}`);
  }
  return move(["rejected"], {}, "escalated", a.note);
}
