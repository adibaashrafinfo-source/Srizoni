import { NextRequest, NextResponse } from "next/server";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { adminProductSchema, missingCategory, createProduct } from "@/lib/product-input";

// POST /api/admin/products  { vendorId, ...product fields }
// Admin lists a product on behalf of an approved vendor. The vendor must be
// APPROVED: a product from a pending or rejected store would never show.
export async function POST(req: NextRequest) {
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
  if (body === null) {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = adminProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { vendorId, ...data } = parsed.data;

  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true, status: true } });
  if (!vendor || vendor.status !== "APPROVED") {
    return NextResponse.json(
      { error: { fieldErrors: { vendorId: ["Choose an approved vendor."] } } },
      { status: 400 },
    );
  }

  const categoryError = await missingCategory(data.categoryId);
  if (categoryError) {
    return NextResponse.json({ error: { fieldErrors: { categoryId: [categoryError] } } }, { status: 400 });
  }

  const product = await createProduct(vendor.id, data);
  return NextResponse.json({ product }, { status: 201 });
}
