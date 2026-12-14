import { prisma } from "@/lib/prisma";
import {
  productCardInclude,
  approvedProductWhere,
  toProductCard,
  PRODUCTS_PAGE_SIZE,
  type ProductCardData,
} from "@/lib/products";
import HeroCarousel from "@/components/home/HeroCarousel";
import PromoBanner from "@/components/home/PromoBanner";
import { loadSiteContent } from "@/lib/site";
import FlashDealsStrip from "@/components/home/FlashDealsStrip";
import CategoryStrip, { type CategoryStripItem } from "@/components/home/CategoryStrip";
import CategoryGrid, { type CategoryTile } from "@/components/home/CategoryGrid";
import ProductGrid from "@/components/home/ProductGrid";
import Footer from "@/components/home/Footer";
import WelcomeModal from "@/components/home/WelcomeModal";
import { isDemoMode, demoCategories, demoProducts } from "@/lib/demo";

// Storefront homepage — sections and order come from design/layout-spec.md §2.
export const dynamic = "force-dynamic";

/**
 * TODO(schema): flash deals have no window of their own — Product has no
 * dealEndsAt field — so every discounted product shares a rolling deadline at
 * the end of the current day. Add Product.dealEndsAt for per-product windows.
 */
function endOfTodayISO(): string {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end.toISOString();
}

type HomeData = {
  gridProducts: ProductCardData[];
  flashDeals: ProductCardData[];
  stripCategories: CategoryStripItem[];
  tileCategories: CategoryTile[];
};

/** Preview mode (no DATABASE_URL): the same sections, from the sample catalog. */
function loadDemoHome(): HomeData {
  const cards = demoProducts.slice(0, PRODUCTS_PAGE_SIZE).map(toProductCard);
  const categories = [...demoCategories].sort((a, b) => a.name.localeCompare(b.name));
  return {
    gridProducts: cards,
    flashDeals: demoProducts
      .filter((p) => p.compareAtPrice !== null)
      .slice(0, 12)
      .map(toProductCard)
      .filter((p) => p.discountPct !== null),
    stripCategories: categories.map(({ id, name, slug }) => ({ id, name, slug })),
    tileCategories: categories.map((c) => {
      const inCategory = demoProducts.filter((p) => p.categoryId === c.id);
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        imageUrl: inCategory[0]?.images[0]?.url ?? null,
        productCount: inCategory.length,
      };
    }),
  };
}

async function loadHome(): Promise<HomeData> {
  const [products, flashDealProducts, categories] = await Promise.all([
    prisma.product.findMany({
      where: approvedProductWhere,
      include: productCardInclude,
      orderBy: { createdAt: "desc" },
      take: PRODUCTS_PAGE_SIZE,
    }),
    prisma.product.findMany({
      where: { ...approvedProductWhere, compareAtPrice: { not: null } },
      include: productCardInclude,
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.category.findMany({
      where: { parentId: null },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { products: { where: approvedProductWhere } } },
        products: {
          where: approvedProductWhere,
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
        },
      },
      orderBy: { name: "asc" },
      take: 12,
    }),
  ]);

  const gridProducts: ProductCardData[] = products.map(toProductCard);

  // A card only belongs in the strip once we know it is genuinely discounted.
  const flashDeals: ProductCardData[] = flashDealProducts
    .map(toProductCard)
    .filter((p) => p.discountPct !== null);

  const stripCategories: CategoryStripItem[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }));

  const tileCategories: CategoryTile[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    imageUrl: c.products[0]?.images[0]?.url ?? null,
    productCount: c._count.products,
  }));

  return { gridProducts, flashDeals, stripCategories, tileCategories };
}

export default async function HomePage() {
  const [{ gridProducts, flashDeals, stripCategories, tileCategories }, site] = await Promise.all([
    isDemoMode ? Promise.resolve(loadDemoHome()) : loadHome(),
    loadSiteContent(),
  ]);
  const heroSlides = site.heroSlides.filter((s) => s.isActive);

  return (
    <>
      <main className="container">
        {heroSlides.length > 0 && <HeroCarousel slides={heroSlides} />}
        <PromoBanner text={site.settings["home.banner.text"]} href={site.settings["home.banner.href"]} />
        <FlashDealsStrip
          title={site.settings["home.flash.title"]}
          products={flashDeals}
          deadline={endOfTodayISO()}
        />
        {/* The tiles already link every category with a picture; the letter strip is only the fallback when none has one. */}
        {tileCategories.some((c) => c.imageUrl) ? null : <CategoryStrip categories={stripCategories} />}
        <CategoryGrid categories={tileCategories} />
        <ProductGrid initialProducts={gridProducts} categories={stripCategories} />
      </main>
      <Footer />
      <WelcomeModal />
    </>
  );
}
