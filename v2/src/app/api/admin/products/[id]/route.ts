export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { UnknownVariant, categoryExists, productInputSchema, updateProduct } from "@/lib/product-input";

const patchSchema = z.object({ isActive: z.boolean().optional(), isFeatured: z.boolean().optional() }).refine((b) => b.isActive !== undefined || b.isFeatured !== undefined, { message: "Nothing to update" });
const productId = (raw: string) => (/^\d{1,9}$/.test(raw) ? Number(raw) : -1);

// PATCH: show/hide and feature switches on the products list.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const res = await db.product.updateMany({ where: { id: productId(params.id) }, data: parsed.data });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

// PUT: the full edit form.
export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const id = productId(params.id);
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  if (!(await db.product.findUnique({ where: { id }, select: { id: true } }))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await categoryExists(parsed.data.categoryId))) return NextResponse.json({ error: "Unknown category" }, { status: 400 });
  try {
    await updateProduct(id, parsed.data);
  } catch (e) {
    if (e instanceof UnknownVariant) return NextResponse.json({ error: "A variant was changed somewhere else. Reload and try again." }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}

// DELETE: only a product nobody has ordered. One with orders is hidden instead, so order history keeps its name and picture.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const id = productId(params.id);
  if (!(await db.product.findUnique({ where: { id }, select: { id: true } }))) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (await db.orderItem.count({ where: { productId: id } })) return NextResponse.json({ error: "This product has orders, so it can't be deleted. Hide it instead." }, { status: 409 });
  await db.product.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
