import type { Prisma } from "@prisma/client";

/**
 * Shared product-card shape used by both the homepage server query and the
 * /api/products pagination endpoint, so a card looks identical whether it
 * arrived with the first render or with an infinite-scroll page.
 */

/**
 * Storefront visibility rule (CLAUDE.md: vendors list only after admin
 * approval). Every public product query — homepage, /api/products, search,
 * category — must include this. Products from pending, rejected or suspended
 * vendors never reach a customer.
 */
export const approvedProductWhere = {
  isActive: true,
  vendor: { status: "APPROVED" },
} as const satisfies Prisma.ProductWhereInput;

export const productCardInclude = {
  images: { take: 1, orderBy: { sortOrder: "asc" } },
  vendor: { select: { storeName: true } },
  reviews: { where: { isHidden: false }, select: { rating: true } },
} satisfies Prisma.ProductInclude;

export const PLACEHOLDER_IMAGE = "/uploads/placeholder.svg";

export type ProductCardData = {
  id: string;
  slug: string;
  title: string;
  /** Money crosses the boundary as Number for display only (CLAUDE.md). */
  price: number;
  compareAtPrice: number | null;
  /** Rounded whole percent, e.g. 42 -> badge reads "-42%". Null when not discounted. */
  discountPct: number | null;
  imageUrl: string;
  vendorName: string;
  rating: number | null;
  reviewCount: number;
};

/** Loose input: Prisma Decimal on the server, JSON string over the wire. */
type RawProduct = {
  id: string;
  slug: string;
  title: string;
  price: unknown;
  compareAtPrice?: unknown;
  images?: { url: string }[] | null;
  vendor?: { storeName: string } | null;
  reviews?: { rating: number }[] | null;
};

export function toProductCard(p: RawProduct): ProductCardData {
  // Decimal | string | number -> Number, once, at the read boundary.
  const price = Number(p.price);
  const rawCompare =
    p.compareAtPrice === null || p.compareAtPrice === undefined
      ? null
      : Number(p.compareAtPrice);

  // Only treat it as a deal when it is actually higher than the live price.
  const compareAtPrice = rawCompare !== null && rawCompare > price ? rawCompare : null;
  const discountPct =
    compareAtPrice !== null
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : null;

  const reviews = p.reviews ?? [];
  const reviewCount = reviews.length;
  const rating =
    reviewCount > 0 ? reviews.reduce((sum: number, r) => sum + r.rating, 0) / reviewCount : null;

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price,
    compareAtPrice,
    discountPct,
    imageUrl: p.images?.[0]?.url || PLACEHOLDER_IMAGE,
    vendorName: p.vendor?.storeName ?? "",
    rating,
    reviewCount,
  };
}

export const PRODUCTS_PAGE_SIZE = 24;

// ---------------------------------------------------------------------------
// Product detail options (UI-4). Client-safe: labels and allowed values only.
// ---------------------------------------------------------------------------

export const PRODUCT_BADGES = ["BEST_SELLER", "NEW_ARRIVAL", "FREE_SHIPPING", "LIMITED_OFFER"] as const;
export type ProductBadge = (typeof PRODUCT_BADGES)[number];

export const PRODUCT_BADGE_LABELS: Record<ProductBadge, string> = {
  BEST_SELLER: "Best seller",
  NEW_ARRIVAL: "New arrival",
  FREE_SHIPPING: "Free shipping",
  LIMITED_OFFER: "Limited offer",
};

export const PRODUCT_CONDITIONS = ["NEW", "USED", "REFURBISHED"] as const;
export type ProductConditionValue = (typeof PRODUCT_CONDITIONS)[number];

export const PRODUCT_CONDITION_LABELS: Record<ProductConditionValue, string> = {
  NEW: "New",
  USED: "Used",
  REFURBISHED: "Refurbished",
};

/** Badges are stored as JSON; keep only values we know how to label. */
export function parseBadges(raw: unknown): ProductBadge[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((b): b is ProductBadge => (PRODUCT_BADGES as readonly string[]).includes(b as string));
}
