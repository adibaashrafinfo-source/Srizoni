export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

const patchSchema = z.object({ status: z.enum(["pending", "approved", "suspended"]).optional(), commissionRate: z.number().min(0).max(50).optional() }).refine((b) => b.status !== undefined || b.commissionRate !== undefined, { message: "Nothing to update" });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  const seller = await db.seller.findUnique({ where: { id: Number(params.id) } });
  if (!seller) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await db.$transaction(async (tx) => {
    await tx.seller.update({ where: { id: seller.id }, data: parsed.data });
    // Approval promotes the owner to seller; suspension keeps the role but requireSeller() checks the status.
    if (parsed.data.status === "approved") await tx.user.updateMany({ where: { id: seller.userId, role: "customer" }, data: { role: "seller" } });
  });
  return NextResponse.json({ ok: true });
}
