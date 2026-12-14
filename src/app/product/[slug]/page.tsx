import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  productCardInclude,
  approvedProductWhere,
  toProductCard,
  type ProductCardData,
} from "@/lib/products";
import { loadSiteContent } from "@/lib/site";
import ProductGallery from "@/components/product/ProductGallery";
import BuyPanel from "@/components/product/BuyPanel";
import RatingSummary from "@/components/product/RatingSummary";
import Collapsible from "@/components/product/Collapsible";
import ReviewList, { type ReviewItem } from "@/components/product/ReviewList";
import VendorProductsRail from "@/components/product/VendorProductsRail";
import ServiceRows, { type ServiceRow } from "@/components/product/ServiceRows";
import StoreCard from "@/components/product/StoreCard";
import Footer from "@/components/home/Footer";
import { isDemoMode, demoProductBySlug, demoProducts } from "@/lib/demo";

// Product detail page — built to design/layout-spec.md section 3.
export const dynamic = "force-dynamic";

// TODO(courier): hard-coded until a courier is chosen per order. CourierBooking
// already models "steadfast" | "pathao"; surface the real provider + SLA here
// once courier API wiring lands.
const DELIVERY_ESTIMATE = "3–5 days via Steadfast";

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** What this page reads from a product, whether it came from Prisma or the demo catalog. */
type PdpProduct = {
  id: string;
  title: string;
  description: string;
  price: unknown;
  compareAtPrice: unknown | null;
  stock: number;
  isActive: boolean;
  vendorId: string;
  images: { id: string; url: string }[];
  vendor: { storeName: string; storeSlug: string };
  category: { name: string; slug: string } | null;
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: Date;
    customer: { name: string };
  }[];
};

/**
 * Returns null for anything a shopper must not see: unknown slug, inactive
 * product, or a vendor that is not APPROVED (CLAUDE.md storefront rule). The
 * same approvedProductWhere filter the homepage uses.
 */
async function loadProduct(slug: string): Promise<PdpProduct | null> {
  // Preview mode (no DATABASE_URL): read from the sample catalog.
  if (isDemoMode) return demoProductBySlug(slug) ?? null;
  return await prisma.product.findFirst({
    where: { slug, ...approvedProductWhere },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      vendor: true,
      category: true,
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { customer: { select: { name: true } } },
      },
    },
  });
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await loadProduct(params.slug);
  if (!product) notFound();

  // Money crosses the boundary once, as Number, for display only.
  const price = Number(product.price);
  const rawCompare = product.compareAtPrice === null ? null : Number(product.compareAtPrice);
  const compareAtPrice = rawCompare !== null && rawCompare > price ? rawCompare : null;
  const discountPct =
    compareAtPrice !== null
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : null;

  const reviewCount = product.reviews.length;
  const rating =
    reviewCount > 0
      ? product.reviews.reduce((sum: number, r) => sum + r.rating, 0) / reviewCount
      : null;

  const reviews: ReviewItem[] = product.reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: dateFmt.format(r.createdAt),
    customerName: r.customer.name,
  }));

  const site = await loadSiteContent();
  const serviceRows: ServiceRow[] = [
    { title: "Delivery", body: DELIVERY_ESTIMATE },
    { title: site.settings["trust.1.title"], body: site.settings["trust.1.body"] },
    { title: site.settings["trust.2.title"], body: site.settings["trust.2.body"] },
    { title: site.settings["trust.3.title"], body: site.settings["trust.3.body"] },
  ].filter((row) => row.title.trim() !== "");

  // Other products from the same approved store, and that store's product count.
  let vendorProducts: ProductCardData[];
  let storeProductCount: number;
  if (isDemoMode) {
    const sameStore = demoProducts.filter((p) => p.vendorId === product.vendorId && p.id !== product.id);
    vendorProducts = sameStore.slice(0, 10).map(toProductCard);
    storeProductCount = sameStore.length + 1;
  } else {
    const [rows, count] = await Promise.all([
      prisma.product.findMany({
        where: { ...approvedProductWhere, vendorId: product.vendorId, NOT: { id: product.id } },
        include: productCardInclude,
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.product.count({ where: { ...approvedProductWhere, vendorId: product.vendorId } }),
    ]);
    vendorProducts = rows.map(toProductCard);
    storeProductCount = count;
  }

  return (
    <>
      <main className="container pdp">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {product.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/category/${product.category.slug}`}>{product.category.name}</Link>
            </>
          )}
        </nav>

        <div className="pdp__layout">
          <ProductGallery images={product.images} title={product.title} />

          <div className="pdp__info">
            <h1 className="pdp__title">{product.title}</h1>

            <RatingSummary rating={rating} reviewCount={reviewCount} />

            <div className="pdp__price">
              <span className="pdp__price-now">৳{price.toFixed(0)}</span>
              {compareAtPrice !== null && (
                <del className="pdp__price-was">৳{compareAtPrice.toFixed(0)}</del>
              )}
              {discountPct !== null && (
                <span className="pdp__deal-badge">-{discountPct}%</span>
              )}
            </div>

            {/* TODO(variants): Product has no variant/option model in
                prisma/schema.prisma yet, so there is nothing to render. Add
                ProductVariant (name, value, stock) with the UI-4 admin upload,
                then render pill buttons here per layout-spec.md section 3. */}

            <BuyPanel productId={product.id} stock={product.stock} />

            <ServiceRows rows={serviceRows} />

            <StoreCard
              storeName={product.vendor.storeName}
              storeSlug={product.vendor.storeSlug}
              productCount={storeProductCount}
            />
          </div>
        </div>

        <section className="pdp__sections" aria-label="Product details">
          <Collapsible title="Description" defaultOpen>
            <p className="pdp__description">{product.description}</p>
          </Collapsible>

          <Collapsible title="Specifications">
            {/* TODO(schema): there is no specifications field on Product. These
                are the only structured attributes available today. UI-4 adds a
                ProductSpec table (productId, label, value, sortOrder) for
                admin-entered specs. */}
            <dl className="specs">
              <div className="specs__row">
                <dt>Category</dt>
                <dd>{product.category?.name ?? "Uncategorised"}</dd>
              </div>
              <div className="specs__row">
                <dt>Sold by</dt>
                <dd>{product.vendor.storeName}</dd>
              </div>
              <div className="specs__row">
                <dt>Availability</dt>
                <dd>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</dd>
              </div>
            </dl>
          </Collapsible>

          <Collapsible
            title={reviewCount > 0 ? `Reviews (${reviewCount})` : "Reviews"}
            id="reviews"
            defaultOpen
          >
            <ReviewList reviews={reviews} />
          </Collapsible>

          {vendorProducts.length > 0 && (
            <Collapsible title={`More from ${product.vendor.storeName}`} defaultOpen>
              <VendorProductsRail products={vendorProducts} />
            </Collapsible>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
