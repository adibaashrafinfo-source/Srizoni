export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { CATEGORY_ICON_NAMES } from "@/lib/category-icons";

const schema = z.object({ isActive: z.boolean().optional(), name: z.string().trim().min(2).max(100).optional(), sortOrder: z.number().int().min(0).max(10_000).optional(), icon: z.enum(CATEGORY_ICON_NAMES as [string, ...string[]]).nullable().optional() }).refine((b) => Object.keys(b).length > 0, "Nothing to update");

// Name, icon and order can change; the slug (the URL) stays, so links never break.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const res = await db.category.updateMany({ where: { id: Number(params.id) }, data: parsed.data });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
