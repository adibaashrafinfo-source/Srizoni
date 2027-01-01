import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { keyIds } from "@/lib/variant-key";

/** One product as the add/edit forms send it (seller "Add product", admin "Add product" and admin "Edit"). */
export const productInputSchema = z
  .object({
    title: z.string().trim().min(5).max(300),
    categoryId: z.number().int().positive(),
    description: z.string().trim().max(5000).optional(),
    price: z.number().positive().max(10_000_000),
    originalPrice: z.number().positive().max(10_000_000),
    stockQuantity: z.number().int().min(0).max(1_000_000),
    badge: z.string().trim().max(50).optional(),
    dhakaOnly: z.boolean().optional(), // eggs, live fish, chicken: Dhaka city addresses only
    imageUrls: z.array(z.string().trim().max(500).regex(/^(https:\/\/|\/images\/products\/|\/uploads\/files\/[a-f0-9]{32}\.(jpg|png|webp)$)/, "Image must be an uploaded file or an https:// link")).min(1).max(8),
    // id: an existing variant being edited (admin edit); absent for a new one.
    variants: z.array(z.object({ id: z.number().int().positive().optional(), type: z.string().trim().min(1).max(50), value: z.string().trim().min(1).max(100), priceAdjustment: z.number().min(-1_000_000).max(1_000_000).default(0), stockQuantity: z.number().int().min(0).max(1_000_000) })).max(30).default([]),
    specs: z.array(z.object({ key: z.string().trim().min(1).max(100), value: z.string().trim().min(1).max(300) })).max(30).default([]),
  })
  .refine((b) => b.originalPrice >= b.price, { message: "Original price must be at least the sale price" });
export type ProductInput = z.infer<typeof productInputSchema>;

const discount = (b: ProductInput) => Math.round(((b.originalPrice - b.price) / b.originalPrice) * 100);
const core = (b: ProductInput) => ({
  categoryId: b.categoryId, title: b.title, description: b.description || null, price: b.price, originalPrice: b.originalPrice,
  discountPercent: discount(b), stockQuantity: b.stockQuantity, badge: b.badge || null,
  ...(b.dhakaOnly === undefined ? {} : { dhakaOnly: b.dhakaOnly }),
});

export async function categoryExists(id: number) {
  return (await db.category.findUnique({ where: { id }, select: { id: true } })) !== null;
}

export async function createProduct(sellerId: number, b: ProductInput) {
  let slug = slugify(b.title);
  if (await db.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  return db.product.create({
    data: {
      sellerId, slug, ...core(b),
      images: { create: b.imageUrls.map((imageUrl, i) => ({ imageUrl, sortOrder: i })) },
      variants: { create: b.variants.map((v) => ({ variantType: v.type, variantValue: v.value, priceAdjustment: v.priceAdjustment, stockQuantity: v.stockQuantity })) },
      specs: { create: b.specs.map((s, i) => ({ specKey: s.key, specValue: s.value, sortOrder: i })) },
    },
  });
}

/**
 * Replace a product's details, pictures and specs. The slug (its web address) stays. Variants are matched by id:
 * edited ones are updated, new ones created; a removed one is deleted unless an order line points at it, in which
 * case it is kept with no stock so the order history still names it.
 */
export async function updateProduct(id: number, b: ProductInput) {
  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.productVariant.findMany({ where: { productId: id }, select: { id: true } });
    const keep = new Set(b.variants.flatMap((v) => (v.id ? [v.id] : [])));
    if ([...keep].some((v) => !existing.some((e) => e.id === v))) throw new UnknownVariant();
    await tx.product.update({ where: { id }, data: core(b) });
    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productImage.createMany({ data: b.imageUrls.map((imageUrl, i) => ({ productId: id, imageUrl, sortOrder: i })) });
    await tx.productSpec.deleteMany({ where: { productId: id } });
    await tx.productSpec.createMany({ data: b.specs.map((s, i) => ({ productId: id, specKey: s.key, specValue: s.value, sortOrder: i })) });
    for (const v of b.variants) {
      const data = { variantType: v.type, variantValue: v.value, priceAdjustment: v.priceAdjustment, stockQuantity: v.stockQuantity };
      if (v.id) await tx.productVariant.update({ where: { id: v.id }, data });
      else await tx.productVariant.create({ data: { productId: id, ...data } });
    }
    for (const { id: vid } of existing.filter((e) => !keep.has(e.id))) {
      // Kept (with no stock for sale) while an order line or a hub's stock still points at it.
      const held = await tx.hubStock.findMany({ where: { productId: id, quantity: { gt: 0 } }, select: { variantKey: true } });
      const used = (await tx.orderItem.count({ where: { variantId: vid } })) + held.filter((h) => keyIds(h.variantKey).includes(vid)).length;
      if (used) await tx.productVariant.update({ where: { id: vid }, data: { stockQuantity: 0 } });
      else await tx.productVariant.delete({ where: { id: vid } });
    }
  });
}
export class UnknownVariant extends Error {}
