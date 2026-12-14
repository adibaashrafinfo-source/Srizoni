import { prisma } from "@/lib/prisma";
import {
  productCardInclude,
  toProductCard,
  PRODUCTS_PAGE_SIZE,
  type ProductCardData,
} from "@/lib/products";
import { isDemoMode, demoProducts } from "@/lib/demo";

/**
 * Shared listing query for /search, /category/[slug] and /store/[slug].
 *
 * Only products from APPROVED vendors are listed (CLAUDE.md: vendor login and
 * listing wait for admin approval). Pages are 1-based; one extra row is fetched
 * so "next page" is known without a COUNT query.
 */
export type ListingFilter = {
  q?: string;
  categorySlug?: string;
  vendorSlug?: string;
  page: number;
};

export type ListingResult = {
  products: ProductCardData[];
  page: number;
  hasPrev: boolean;
  hasNext: boolean;
};

function normalisePage(raw: number): number {
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
}

export async function loadListing(filter: ListingFilter): Promise<ListingResult> {
  const page = normalisePage(filter.page);
  const skip = (page - 1) * PRODUCTS_PAGE_SIZE;
  const q = filter.q?.trim() || undefined;

  if (isDemoMode) {
    const needle = q?.toLowerCase();
    const matches = demoProducts.filter(
      (p) =>
        (!filter.categorySlug || p.category.slug === filter.categorySlug) &&
        (!filter.vendorSlug || p.vendor.storeSlug === filter.vendorSlug) &&
        (!needle || p.title.toLowerCase().includes(needle)),
    );
    const window = matches.slice(skip, skip + PRODUCTS_PAGE_SIZE + 1);
    return {
      products: window.slice(0, PRODUCTS_PAGE_SIZE).map(toProductCard),
      page,
      hasPrev: page > 1,
      hasNext: window.length > PRODUCTS_PAGE_SIZE,
    };
  }

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      vendor: {
        status: "APPROVED",
        ...(filter.vendorSlug ? { storeSlug: filter.vendorSlug } : {}),
      },
      ...(filter.categorySlug ? { category: { slug: filter.categorySlug } } : {}),
      ...(q ? { title: { contains: q } } : {}),
    },
    include: productCardInclude,
    orderBy: { createdAt: "desc" },
    skip,
    take: PRODUCTS_PAGE_SIZE + 1,
  });

  return {
    products: rows.slice(0, PRODUCTS_PAGE_SIZE).map(toProductCard),
    page,
    hasPrev: page > 1,
    hasNext: rows.length > PRODUCTS_PAGE_SIZE,
  };
}
