export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { categoryExists, createProduct, productInputSchema } from "@/lib/product-input";

// POST /api/admin/products: an admin lists a product for one of the shops.
export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const sellerId = z.object({ sellerId: z.number().int().positive() }).safeParse(body);
  if (!sellerId.success) return NextResponse.json({ error: "Choose a shop" }, { status: 400 });
  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  const seller = await db.seller.findUnique({ where: { id: sellerId.data.sellerId }, select: { status: true } });
  if (!seller) return NextResponse.json({ error: "Unknown shop" }, { status: 400 });
  if (!(await categoryExists(parsed.data.categoryId))) return NextResponse.json({ error: "Unknown category" }, { status: 400 });
  const product = await createProduct(sellerId.data.sellerId, parsed.data);
  return NextResponse.json({ id: product.id, slug: product.slug }, { status: 201 });
}
