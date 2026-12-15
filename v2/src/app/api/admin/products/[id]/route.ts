export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

const patchSchema = z.object({ isActive: z.boolean().optional(), isFeatured: z.boolean().optional() }).refine((b) => b.isActive !== undefined || b.isFeatured !== undefined, { message: "Nothing to update" });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const res = await db.product.updateMany({ where: { id: Number(params.id) }, data: parsed.data });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
