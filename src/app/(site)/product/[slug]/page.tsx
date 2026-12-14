import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/customer";
import { REVIEW_COMMENT_MAX, hasReceivedProduct, publicReviewerName, visibleReviewWhere } from "@/lib/reviews";
import {
  productCardInclude,
  approvedProductWhere,
  toProductCard,
  type ProductCardData,
} from "@/lib/products";
import { loadSiteContent } from "@/lib/site";
import {
  parseBadges,
  PRODUCT_BADGE_LABELS,
  PRODUCT_CONDITION_LABELS,
  type ProductConditionValue,
} from "@/lib/products";
import ProductGallery from "@/components/product/ProductGallery";
import BuyPanel from "@/components/product/BuyPanel";
import RatingSummary from "@/components/product/RatingSummary";
import Collapsible from "@/components/product/Collapsible";
import ReviewList, { type ReviewItem } from "@/components/product/ReviewList";
import ReviewForm from "@/components/product/ReviewForm";
import VendorProductsRail from "@/components/product/VendorProductsRail";
import ServiceRows, { type ServiceRow } from "@/components/product/ServiceRows";
import StoreCard from "@/components/product/StoreCard";
import Footer from "@/components/home/Footer";
import { isDemoMode, demoProductBySlug, demoProducts } from "@/lib/demo";

// Product detail page — built to design/layout-spec.md section 3.
export const dynamic = "force-dynamic";

// TODO(courier): the delivery window is entered per product (UI-4). The courier
// provider is not shown yet; surface Steadfast/Pathao here once courier API
// wiring lands (CourierBooking already models both).

/** "3 days" or "3–5 days", from the product's delivery window. */
function deliveryText(min: number, max: number): string {
  return min === max ? `${min} day${min === 1 ? "" : "s"}` : `${min}–${max} days`;
}

/** Delivery fee as shown to shoppers: "Free" or "৳60". */
function feeText(fee: number): string {
  return fee > 0 ? `৳${fee.toFixed(0)}` : "Free";
}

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
  condition: string;
  badges: unknown;
  shippingFee: unknown;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  returnDays: number;
  warrantyText: string | null;
  specs: { id: string; label: string; value: string }[];
  variantOptionName: string | null;
  variants: { id: string; value: string; stock: number }[];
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
      specs: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" }, select: { id: true, value: true, stock: true } },
      reviews: {
        where: visibleReviewWhere,
        orderBy: { createdAt: "desc" },
        include: { customer: { select: { name: true } } },
      },
    },
  });
}

type ReviewerState =
  | { kind: "signed-out" }
  | { kind: "not-received" }
  | { kind: "can"; mine: { rating: number; comment: string; isHidden: boolean } | null };

async function reviewerState(productId: string): Promise<ReviewerState> {
  const customerId = await getSessionUserId();
  if (!customerId) return { kind: "signed-out" };
  if (!(await hasReceivedProduct(customerId, productId))) return { kind: "not-received" };
  const mine = await prisma.review.findUnique({
    where: { productId_customerId: { productId, customerId } },
    select: { rating: true, comment: true, isHidden: true },
  });
  return { kind: "can", mine: mine ? { rating: mine.rating, comment: mine.comment ?? "", isHidden: mine.isHidden } : null };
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
    customerName: publicReviewerName(r.customer.name),
  }));

  // Who may write a review here: a signed-in customer with a delivered order of this product.
  const reviewer = isDemoMode ? null : await reviewerState(product.id);

  const site = await loadSiteContent();
  const shippingFee = Number(product.shippingFee);
  const badges = parseBadges(product.badges);
  const conditionLabel =
    PRODUCT_CONDITION_LABELS[product.condition as ProductConditionValue] ?? product.condition;
  const serviceRows: ServiceRow[] = [
    {
      title: "Delivery",
      body: `${deliveryText(product.deliveryMinDays, product.deliveryMaxDays)} · ${
        shippingFee > 0 ? `${feeText(shippingFee)} delivery fee` : "free delivery"
      }`,
    },
    {
      title: "Returns",
      body: product.returnDays > 0 ? `${product.returnDays}-day returns` : "No returns on this item",
    },
    ...(product.warrantyText ? [{ title: "Warranty", body: product.warrantyText }] : []),
    { title: site.settings["trust.1.title"], body: site.settings["trust.1.body"] },
    { title: site.settings["trust.2.title"], body: site.settings["trust.2.body"] },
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

            {(badges.length > 0 || product.condition !== "NEW") && (
              <ul className="pdp__badges" aria-label="Product highlights">
                {badges.map((b) => (
                  <li key={b} className="pdp__badge">
                    {PRODUCT_BADGE_LABELS[b]}
                  </li>
                ))}
                {product.condition !== "NEW" && <li className="pdp__badge pdp__badge--condition">{conditionLabel}</li>}
              </ul>
            )}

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

            <BuyPanel
              productId={product.id}
              stock={product.stock}
              variantOptionName={product.variantOptionName}
              variants={product.variants}
            />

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
            <dl className="specs">
              {product.specs.map((s) => (
                <div className="specs__row" key={s.id}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
              <div className="specs__row">
                <dt>Condition</dt>
                <dd>{conditionLabel}</dd>
              </div>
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
            <div id="write-review">
              {reviewer?.kind === "can" ? (
                <ReviewForm productId={product.id} initial={reviewer.mine} maxLength={REVIEW_COMMENT_MAX} />
              ) : reviewer?.kind === "signed-out" ? (
                <p className="muted-note">
                  <Link href={`/login?callbackUrl=${encodeURIComponent(`/product/${params.slug}#write-review`)}`}>Sign in</Link>{" "}
                  to review this product after it has been delivered to you.
                </p>
              ) : reviewer?.kind === "not-received" ? (
                <p className="muted-note">You can review this product once an order containing it has been delivered.</p>
              ) : null}
            </div>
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
