import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import * as demo from "@/lib/demo/data";
import { discountPercent } from "@/lib/utils";
import type { CategoryData, DealData, ProductCardData, ProductDetail, ReviewData } from "@/types";

/** Money is Decimal in the database; it becomes a Number here, at the read boundary. */
const cardSelect = {
  id: true,
  title: true,
  slug: true,
  price: true,
  originalPrice: true,
  discountPercent: true,
  rating: true,
  reviewCount: true,
  badge: true,
  soldCount: true,
  seller: { select: { rating: true } },
  images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { imageUrl: true } },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export function toCard(p: CardRow): ProductCardData {
  const price = Number(p.price);
  const originalPrice = Number(p.originalPrice);
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    image: p.images[0]?.imageUrl ?? "/images/products/placeholder.svg",
    price,
    originalPrice,
    discount: p.discountPercent || discountPercent(price, originalPrice),
    rating: Number(p.rating),
    reviewCount: p.reviewCount,
    badge: p.badge,
    soldCount: p.soldCount,
    starStore: Number(p.seller.rating ?? 0) >= 4.8,
  };
}

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "rating" | "best-selling";

export interface ProductQuery {
  category?: string; // slug (parent or child)
  seller?: string; // shop slug
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: SortKey;
  skip?: number;
  take?: number;
}

function orderFor(sort: SortKey | undefined): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "newest":
      return [{ createdAt: "desc" }];
    case "price-asc":
      return [{ price: "asc" }];
    case "price-desc":
      return [{ price: "desc" }];
    case "rating":
      return [{ rating: "desc" }, { reviewCount: "desc" }];
    case "best-selling":
      return [{ soldCount: "desc" }];
    default:
      return [{ isFeatured: "desc" }, { soldCount: "desc" }, { id: "asc" }];
  }
}

/** Named products in the order given (home banner). Ones that are gone or hidden are simply left out. */
export async function listProductsBySlugs(slugs: string[]): Promise<ProductCardData[]> {
  if (slugs.length === 0) return [];
  if (isDemo) return demo.demoProductsBySlugs(slugs);
  const rows = await db.product.findMany({ where: { slug: { in: slugs }, isActive: true, seller: { status: "approved" } }, select: cardSelect });
  const found = new Map(rows.map((r) => [r.slug, toCard(r)]));
  return slugs.flatMap((s) => found.get(s) ?? []);
}

/** Every visible product as slug + title, for the banner's product pickers in the admin panel. */
export async function listProductOptions(): Promise<{ slug: string; title: string }[]> {
  if (isDemo) return demo.demoProductOptions();
  return db.product.findMany({ where: { isActive: true, seller: { status: "approved" } }, orderBy: { title: "asc" }, take: 1000, select: { slug: true, title: true } });
}

export async function listProducts(query: ProductQuery): Promise<{ items: ProductCardData[]; total: number }> {
  if (isDemo) return demo.demoListProducts(query);
  const where: Prisma.ProductWhereInput = { isActive: true, seller: { status: "approved" } };
  if (query.category) {
    where.category = { OR: [{ slug: query.category }, { parent: { slug: query.category } }] };
  }
  if (query.seller) where.seller = { status: "approved", shopSlug: query.seller };
  if (query.q) where.OR = [{ title: { contains: query.q } }, { description: { contains: query.q } }];
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = { gte: query.minPrice, lte: query.maxPrice };
  }
  if (query.minRating) where.rating = { gte: query.minRating };

  const take = Math.min(Math.max(query.take ?? 20, 1), 60);
  const [rows, total] = await Promise.all([
    db.product.findMany({ where, orderBy: orderFor(query.sort), skip: query.skip ?? 0, take, select: cardSelect }),
    db.product.count({ where }),
  ]);
  return { items: rows.map(toCard), total };
}

/** Sub-categories of a top-level category (by slug), for the search page's filter list. */
export async function listSubcategories(parentSlug: string): Promise<CategoryData[]> {
  if (isDemo) return demo.demoSubcategories(parentSlug);
  const rows = await db.category.findMany({ where: { isActive: true, parent: { slug: parentSlug } }, orderBy: { sortOrder: "asc" } });
  return rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon }));
}

/** One category by slug, with its parent's slug when it is a sub-category. */
export async function getCategory(slug: string): Promise<{ name: string; slug: string; parentSlug: string | null } | null> {
  if (isDemo) return demo.demoCategory(slug);
  const c = await db.category.findFirst({ where: { slug, isActive: true }, include: { parent: { select: { slug: true } } } });
  return c ? { name: c.name, slug: c.slug, parentSlug: c.parent?.slug ?? null } : null;
}

export async function listTopCategories(): Promise<CategoryData[]> {
  if (isDemo) return demo.demoTopCategories();
  const rows = await db.category.findMany({ where: { isActive: true, parentId: null }, orderBy: { sortOrder: "asc" } });
  return rows.map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon }));
}

export async function listDeals(take = 6): Promise<DealData[]> {
  if (isDemo) return demo.demoDeals(take);
  const now = new Date();
  const deals = await db.flashDeal.findMany({
    // Same visibility as the catalogue: no deals for hidden products or unapproved/suspended shops (their pages 404).
    where: { isActive: true, startTime: { lte: now }, endTime: { gt: now }, product: { isActive: true, seller: { status: "approved" } } },
    orderBy: { endTime: "asc" },
    take,
    include: { product: { select: cardSelect } },
  });
  return deals.map((d) => {
    const card = toCard(d.product);
    const dealPrice = Number(d.dealPrice);
    const originalPrice = Number(d.originalPrice);
    return {
      ...card,
      price: dealPrice,
      originalPrice,
      discount: discountPercent(dealPrice, originalPrice),
      dealPrice,
      endTime: d.endTime.toISOString(),
      totalStock: d.totalStock,
      soldStock: d.soldStock,
    };
  });
}

export const productCardSelect = cardSelect;

/** The deal currently live for a product (active, inside its window, stock left), or null. */
export async function liveDealFor(productId: number) {
  const now = new Date();
  const deal = await db.flashDeal.findFirst({ where: { productId, isActive: true, startTime: { lte: now }, endTime: { gt: now } }, orderBy: { dealPrice: "asc" } });
  return deal && deal.soldStock < deal.totalStock ? deal : null;
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  if (isDemo) return demo.demoProductDetail(slug);
  const p = await db.product.findFirst({
    where: { slug, isActive: true, seller: { status: "approved" } },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { id: "asc" } },
      specs: { orderBy: { sortOrder: "asc" } },
      category: { include: { parent: true } },
      seller: true,
    },
  });
  if (!p) return null;
  const grouped = await db.review.groupBy({ by: ["rating"], where: { productId: p.id }, _count: { _all: true } });
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const g of grouped) if (g.rating >= 1 && g.rating <= 5) breakdown[g.rating as 1 | 2 | 3 | 4 | 5] = g._count._all;
  const liveDeal = await liveDealFor(p.id);
  const [itemCount, ahead] = await Promise.all([
    db.product.count({ where: { sellerId: p.sellerId, isActive: true } }),
    db.product.count({ where: { categoryId: p.categoryId, isActive: true, seller: { status: "approved" }, soldCount: { gt: p.soldCount } } }),
  ]);
  const regular = Number(p.price);
  const originalPrice = Number(p.originalPrice);
  const price = liveDeal ? Number(liveDeal.dealPrice) : regular;
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    image: p.images[0]?.imageUrl ?? "/images/products/placeholder.svg",
    price,
    originalPrice,
    discount: liveDeal ? discountPercent(price, originalPrice) : p.discountPercent || discountPercent(price, originalPrice),
    deal: liveDeal ? { dealPrice: price, endTime: liveDeal.endTime.toISOString(), remaining: liveDeal.totalStock - liveDeal.soldStock } : null,
    rating: Number(p.rating),
    reviewCount: p.reviewCount,
    badge: p.badge,
    soldCount: p.soldCount,
    starStore: Number(p.seller.rating ?? 0) >= 4.8,
    description: p.description,
    images: p.images.map((i) => i.imageUrl),
    variants: p.variants.map((v) => ({ id: v.id, type: v.variantType, value: v.variantValue, priceAdjustment: Number(v.priceAdjustment), stock: v.stockQuantity })),
    specs: p.specs.map((s) => ({ key: s.specKey, value: s.specValue })),
    stock: p.stockQuantity,
    category: { name: p.category.name, slug: p.category.slug, parent: p.category.parent ? { name: p.category.parent.name, slug: p.category.parent.slug } : null },
    seller: { id: p.seller.id, shopName: p.seller.shopName, slug: p.seller.shopSlug, rating: p.seller.rating === null ? null : Number(p.seller.rating), totalSales: Number(p.seller.totalSales), itemCount },
    rank: ahead < 10 && p.soldCount > 0 ? { position: ahead + 1, categoryName: p.category.name } : null,
    ratingBreakdown: breakdown,
  };
}

export async function listRelated(productId: number, categoryId: number | undefined, take = 5): Promise<ProductCardData[]> {
  if (isDemo) return demo.demoRelated(productId, take);
  const base = await db.product.findUnique({ where: { id: productId }, select: { categoryId: true } });
  const sameCategory = await db.product.findMany({
    where: { isActive: true, seller: { status: "approved" }, id: { not: productId }, categoryId: categoryId ?? base?.categoryId },
    orderBy: [{ soldCount: "desc" }],
    take,
    select: cardSelect,
  });
  let rows = sameCategory;
  if (rows.length < take) {
    // Small categories: top up with best sellers elsewhere so the section is never half empty.
    const taken = [productId, ...rows.map((r) => r.id)];
    const more = await db.product.findMany({ where: { isActive: true, seller: { status: "approved" }, id: { notIn: taken } }, orderBy: [{ soldCount: "desc" }], take: take - rows.length, select: cardSelect });
    rows = [...rows, ...more];
  }
  return rows.map(toCard);
}

export type ReviewSort = "newest" | "highest" | "lowest" | "helpful";
export interface ReviewQuery { stars?: number; sort?: ReviewSort }

export async function listReviews(productId: number, skip = 0, take = 10, q: ReviewQuery = {}): Promise<ReviewData[]> {
  if (isDemo) return demo.demoReviews(productId, skip, take, q);
  const orderBy =
    q.sort === "highest" ? [{ rating: "desc" as const }, { createdAt: "desc" as const }]
    : q.sort === "lowest" ? [{ rating: "asc" as const }, { createdAt: "desc" as const }]
    : q.sort === "helpful" ? [{ helpfulCount: "desc" as const }, { createdAt: "desc" as const }]
    : [{ createdAt: "desc" as const }];
  const rows = await db.review.findMany({ where: { productId, ...(q.stars ? { rating: q.stars } : {}) }, orderBy, skip, take, include: { user: { select: { name: true } } } });
  return rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, helpfulCount: r.helpfulCount, createdAt: r.createdAt.toISOString(), userName: maskName(r.user.name) }));
}

/** "Rahim Uddin" -> "Rahim U." — reviewer privacy */
function maskName(name: string): string {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
}

export type MenuProduct = { id: number; title: string; slug: string; image: string; price: number };
export type MenuSub = { id: number; name: string; slug: string; image: string | null; products: MenuProduct[] };
export type MenuCategory = { id: number; name: string; slug: string; icon: string | null; image: string | null; products: MenuProduct[]; subs: MenuSub[] };

const toMenuProduct = (p: ProductCardData): MenuProduct => ({ id: p.id, title: p.title, slug: p.slug, image: p.image, price: p.price });
let menuCache: { at: number; data: MenuCategory[] } | null = null;

/**
 * The mega menu: every top category with its sub-categories (each with a picture and its best sellers).
 * Built from a handful of small queries and kept for 5 minutes, since every visitor's first hover asks for it.
 */
export async function getCategoryMenu(): Promise<MenuCategory[]> {
  if (menuCache && Date.now() - menuCache.at < 5 * 60_000) return menuCache.data;
  const tops = await listTopCategories();
  const data = await Promise.all(tops.map(async (c) => {
    const [subs, top] = await Promise.all([listSubcategories(c.slug), listProducts({ category: c.slug, sort: "best-selling", take: 6 })]);
    const withProducts = await Promise.all(subs.map(async (s) => {
      const r = await listProducts({ category: s.slug, sort: "best-selling", take: 6 });
      return { id: s.id, name: s.name, slug: s.slug, image: r.items[0]?.image ?? null, products: r.items.map(toMenuProduct) };
    }));
    return { id: c.id, name: c.name, slug: c.slug, icon: c.icon, image: top.items[0]?.image ?? null, products: top.items.map(toMenuProduct), subs: withProducts };
  }));
  menuCache = { at: Date.now(), data };
  return data;
}
