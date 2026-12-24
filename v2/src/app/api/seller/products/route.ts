export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiSeller } from "@/lib/guard";
import { categoryExists, createProduct, productInputSchema } from "@/lib/product-input";

export async function POST(req: Request) {
  const seller = await apiSeller();
  if (!seller) return NextResponse.json({ error: "Seller access required" }, { status: 403 });
  const parsed = productInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  const b = parsed.data;
  if (!(await categoryExists(b.categoryId))) return NextResponse.json({ error: "Unknown category" }, { status: 400 });
  const product = await createProduct(seller.id, b);
  return NextResponse.json({ id: product.id, slug: product.slug }, { status: 201 });
}
