import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PRODUCT_BADGES, PRODUCT_CONDITIONS } from "@/lib/products";

/**
 * Validation and creation shared by the vendor route (POST /api/products) and
 * the admin route (POST /api/admin/products). Both routes validate the same
 * body; only the vendor id differs (session for vendors, body for admin).
 */

/** ProductImage.url is VARCHAR(191); see the note in src/app/api/products/route.ts. */
const imageRef = z
  .string()
  .trim()
  .min(1)
  .max(191, "Image URL must be 191 characters or fewer")
  .refine((v) => /^https?:\/\/\S+$/.test(v) || /^\/[^\s?#]*$/.test(v), {
    message: "Use an absolute http(s) URL or a root-relative path such as /uploads/photos/item.webp",
  });

/** Money as a Number from the client; handed to Prisma as a fixed 2-decimal string. */
const twoDecimals = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
const money = z
  .number()
  .positive()
  .max(99999999.99, "Price is too large for the price column")
  .refine(twoDecimals, { message: "Price can have at most 2 decimal places" });
const moneyOrFree = z
  .number()
  .min(0, "Shipping fee cannot be negative")
  .max(99999999.99, "Shipping fee is too large")
  .refine(twoDecimals, { message: "Shipping fee can have at most 2 decimal places" });

const productFields = z.object({
  title: z.string().trim().min(3).max(191),
  description: z.string().trim().min(10),
  price: money,
  compareAtPrice: money.optional(),
  stock: z.number().int().min(0),
  categoryId: z.string().trim().min(1).optional(),
  images: z.array(imageRef).min(1).max(8),
  condition: z.enum(PRODUCT_CONDITIONS).default("NEW"),
  badges: z
    .array(z.enum(PRODUCT_BADGES))
    .max(PRODUCT_BADGES.length)
    .default([])
    .refine((list) => new Set(list).size === list.length, { message: "Each badge can be used once" }),
  shippingFee: moneyOrFree.default(0),
  deliveryMinDays: z.number().int().min(1).max(60).default(3),
  deliveryMaxDays: z.number().int().min(1).max(60).default(5),
  returnDays: z.number().int().min(0).max(365).default(7),
  warrantyText: z.string().trim().max(191).optional(),
  variantOptionName: z.string().trim().min(1).max(40).optional(),
  variants: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(60),
        sku: z.string().trim().max(64).optional(),
        stock: z.number().int().min(0).max(99999),
      }),
    )
    .max(30)
    .default([]),
  specs: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(191),
      }),
    )
    .max(20)
    .default([]),
});

function checkRules(v: z.infer<typeof productFields>, ctx: z.RefinementCtx) {
  if (v.compareAtPrice !== undefined && v.compareAtPrice <= v.price) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "The was-price must be higher than the price", path: ["compareAtPrice"] });
  }
  if (v.variants.length > 0 && !v.variantOptionName) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Name the option, for example Size.", path: ["variantOptionName"] });
  }
  const values = v.variants.map((x) => x.value.toLowerCase());
  if (new Set(values).size !== values.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Each option can be listed once.", path: ["variants"] });
  }
  if (v.deliveryMaxDays < v.deliveryMinDays) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "The longest delivery time cannot be shorter than the shortest",
      path: ["deliveryMaxDays"],
    });
  }
}

export const productInputSchema = productFields.superRefine(checkRules);

export const adminProductSchema = productFields
  .extend({ vendorId: z.string().trim().min(1).max(64) })
  .superRefine(checkRules);

export type ProductInput = z.infer<typeof productInputSchema>;

/** "Cotton Panjabi" -> "cotton-panjabi-k3x9f1" (Product.slug is unique). */
export function slugify(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || "product"}-${suffix}`;
}

/** Returns an error message when the category id is stale, otherwise null. */
export async function missingCategory(categoryId: string | undefined): Promise<string | null> {
  if (!categoryId) return null;
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  return category ? null : "That category no longer exists.";
}

/** Creates the product, its images and its specification rows in one write. */
export async function createProduct(vendorId: string, data: ProductInput) {
  return prisma.product.create({
    data: {
      vendorId,
      categoryId: data.categoryId ?? null,
      title: data.title,
      slug: slugify(data.title),
      description: data.description,
      price: data.price.toFixed(2),
      compareAtPrice: data.compareAtPrice === undefined ? null : data.compareAtPrice.toFixed(2),
      // With options, the product total is the sum of the option stocks.
      stock: data.variants.length > 0 ? data.variants.reduce((n, x) => n + x.stock, 0) : data.stock,
      variantOptionName: data.variants.length > 0 ? data.variantOptionName ?? null : null,
      condition: data.condition,
      badges: data.badges.length > 0 ? data.badges : Prisma.DbNull,
      shippingFee: data.shippingFee.toFixed(2),
      deliveryMinDays: data.deliveryMinDays,
      deliveryMaxDays: data.deliveryMaxDays,
      returnDays: data.returnDays,
      warrantyText: data.warrantyText ? data.warrantyText : null,
      images: {
        create: data.images.map((url, sortOrder) => ({ url, sortOrder })),
      },
      variants: {
        create: data.variants.map((x, sortOrder) => ({
          value: x.value,
          sku: x.sku ? x.sku : null,
          stock: x.stock,
          sortOrder,
        })),
      },
      specs: {
        create: data.specs.map((s, sortOrder) => ({ label: s.label, value: s.value, sortOrder })),
      },
    },
    select: { id: true, slug: true, title: true },
  });
}

/**
 * Replaces a product's editable fields. The slug stays as it was, so existing
 * links keep working when a title is corrected.
 *
 * Options are reconciled, not recreated: an option whose value matches an
 * existing one (ignoring case) keeps its row, so cart and order lines that
 * point at it stay attached. Options that were removed are deleted; cart lines
 * for a deleted option are removed by the database (CartItem cascade), while
 * order history keeps its snapshot label (OrderItem.variantId is set to null).
 */
export async function updateProduct(productId: string, data: ProductInput) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.productVariant.findMany({
      where: { productId },
      select: { id: true, value: true },
    });
    const byValue = new Map(existing.map((v) => [v.value.toLowerCase(), v.id]));
    const kept = new Set<string>();

    for (const [sortOrder, x] of data.variants.entries()) {
      const id = byValue.get(x.value.toLowerCase());
      const fields = { value: x.value, sku: x.sku ? x.sku : null, stock: x.stock, sortOrder };
      if (id) {
        kept.add(id);
        await tx.productVariant.update({ where: { id }, data: fields });
      } else {
        await tx.productVariant.create({ data: { productId, ...fields } });
      }
    }

    const removed = existing.filter((v) => !kept.has(v.id)).map((v) => v.id);
    if (removed.length > 0) {
      await tx.productVariant.deleteMany({ where: { id: { in: removed } } });
    }

    await tx.productImage.deleteMany({ where: { productId } });
    await tx.productSpec.deleteMany({ where: { productId } });

    return tx.product.update({
      where: { id: productId },
      data: {
        categoryId: data.categoryId ?? null,
        title: data.title,
        description: data.description,
        price: data.price.toFixed(2),
        compareAtPrice: data.compareAtPrice === undefined ? null : data.compareAtPrice.toFixed(2),
        stock: data.variants.length > 0 ? data.variants.reduce((n, x) => n + x.stock, 0) : data.stock,
        variantOptionName: data.variants.length > 0 ? data.variantOptionName ?? null : null,
        condition: data.condition,
        badges: data.badges.length > 0 ? data.badges : Prisma.DbNull,
        shippingFee: data.shippingFee.toFixed(2),
        deliveryMinDays: data.deliveryMinDays,
        deliveryMaxDays: data.deliveryMaxDays,
        returnDays: data.returnDays,
        warrantyText: data.warrantyText ? data.warrantyText : null,
        images: {
          create: data.images.map((url, sortOrder) => ({ url, sortOrder })),
        },
        specs: {
          create: data.specs.map((s, sortOrder) => ({ label: s.label, value: s.value, sortOrder })),
        },
      },
      select: { id: true, slug: true, title: true },
    });
  });
}
