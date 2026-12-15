export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";

const bodySchema = z
  .object({
    title: z.string().trim().min(5).max(300),
    categoryId: z.number().int().positive(),
    description: z.string().trim().max(5000).optional(),
    price: z.number().positive().max(10_000_000),
    originalPrice: z.number().positive().max(10_000_000),
    stockQuantity: z.number().int().min(0).max(1_000_000),
    badge: z.string().trim().max(50).optional(),
    imageUrls: z.array(z.string().trim().max(500).regex(/^(https:\/\/|\/images\/products\/|\/uploads\/files\/[a-f0-9]{32}\.(jpg|png|webp)$)/, "Image must be an uploaded file or an https:// link")).min(1).max(8),
    variants: z.array(z.object({ type: z.string().trim().min(1).max(50), value: z.string().trim().min(1).max(100), priceAdjustment: z.number().min(-1_000_000).max(1_000_000).default(0), stockQuantity: z.number().int().min(0).max(1_000_000) })).max(30).default([]),
    specs: z.array(z.object({ key: z.string().trim().min(1).max(100), value: z.string().trim().min(1).max(300) })).max(30).default([]),
  })
  .refine((b) => b.originalPrice >= b.price, { message: "Original price must be at least the sale price" });

export async function POST(req: Request) {
  const seller = await apiSeller();
  if (!seller) return NextResponse.json({ error: "Seller access required" }, { status: 403 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid product" }, { status: 400 });
  const b = parsed.data;
  if (!(await db.category.findUnique({ where: { id: b.categoryId } }))) return NextResponse.json({ error: "Unknown category" }, { status: 400 });

  let slug = slugify(b.title);
  if (await db.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const product = await db.product.create({
    data: {
      sellerId: seller.id,
      categoryId: b.categoryId,
      title: b.title,
      slug,
      description: b.description || null,
      price: b.price,
      originalPrice: b.originalPrice,
      discountPercent: Math.round(((b.originalPrice - b.price) / b.originalPrice) * 100),
      stockQuantity: b.stockQuantity,
      badge: b.badge || null,
      images: { create: b.imageUrls.map((imageUrl, i) => ({ imageUrl, sortOrder: i })) },
      variants: { create: b.variants.map((v) => ({ variantType: v.type, variantValue: v.value, priceAdjustment: v.priceAdjustment, stockQuantity: v.stockQuantity })) },
      specs: { create: b.specs.map((s, i) => ({ specKey: s.key, specValue: s.value, sortOrder: i })) },
    },
  });
  return NextResponse.json({ id: product.id, slug: product.slug }, { status: 201 });
}
