import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { productInputSchema, missingCategory, updateProduct } from "@/lib/product-input";

// PATCH /api/admin/products/[id]
//   { isActive: boolean }            -> show or hide the listing (nothing else changes)
//   { ...full product fields }       -> replace the product's editable fields
// The vendor of a product never changes here; a product stays with its store.
const toggleSchema = z.object({ isActive: z.boolean() }).strict();

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json(
      { error: "Preview mode has no database. Connect DATABASE_URL to save products." },
      { status: 409 },
    );
  }

  const body = await req.json().catch(() => null);
  if (body === null || typeof body !== "object") {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const product = await prisma.product.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!product) {
    return NextResponse.json({ error: "That product does not exist." }, { status: 404 });
  }

  if ("isActive" in body) {
    const toggle = toggleSchema.safeParse(body);
    if (!toggle.success) {
      return NextResponse.json({ error: toggle.error.flatten() }, { status: 400 });
    }
    await prisma.product.update({ where: { id: product.id }, data: { isActive: toggle.data.isActive } });
    return NextResponse.json({ ok: true, isActive: toggle.data.isActive });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const categoryError = await missingCategory(parsed.data.categoryId);
  if (categoryError) {
    return NextResponse.json({ error: { fieldErrors: { categoryId: [categoryError] } } }, { status: 400 });
  }

  const updated = await updateProduct(product.id, parsed.data);
  return NextResponse.json({ product: updated });
}
