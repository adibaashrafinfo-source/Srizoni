export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { CATEGORY_ICON_NAMES } from "@/lib/category-icons";

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  icon: z.enum(CATEGORY_ICON_NAMES as [string, ...string[]]).optional(),
  parentId: z.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).default(0),
});

export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid category" }, { status: 400 });
  const b = parsed.data;
  const slug = slugify(b.name);
  if (!slug) return NextResponse.json({ error: "Use letters or digits in the name" }, { status: 400 });
  if (b.parentId) {
    const parent = await db.category.findUnique({ where: { id: b.parentId }, select: { parentId: true } });
    if (!parent) return NextResponse.json({ error: "Parent category not found" }, { status: 400 });
    if (parent.parentId) return NextResponse.json({ error: "Categories can only be two levels deep" }, { status: 400 });
  }
  if (await db.category.findUnique({ where: { slug } })) return NextResponse.json({ error: "A category with that name already exists" }, { status: 409 });
  const row = await db.category.create({ data: { name: b.name, slug, icon: b.icon || null, parentId: b.parentId ?? null, sortOrder: b.sortOrder } });
  return NextResponse.json({ id: row.id }, { status: 201 });
}
