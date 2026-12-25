import Image from "next/image";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductImageGallery from "@/components/product/ProductImageGallery";
import ProductInfo from "@/components/product/ProductInfo";
import RelatedProducts from "@/components/product/RelatedProducts";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import SellerCard from "@/components/product/SellerCard";
import SaveReport from "@/components/product/SaveReport";
import CopyId from "@/components/product/CopyId";
import WishlistButton from "@/components/product/WishlistButton";
import ReviewList from "@/components/review/ReviewList";
import { getProductDetail, listRelated, listReviews } from "@/lib/products";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { SITE_URL, absUrl, jsonLd } from "@/lib/site";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductDetail(params.slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const price = p.deal ? p.deal.dealPrice : p.price;
  const description = `${p.title} price in Bangladesh: ৳${price.toLocaleString("en-US")}. Buy from ${p.seller.shopName} on Srizoni with bKash, Nagad or cash on delivery.`.slice(0, 160);
  const url = `/product/${p.slug}`;
  return { title: p.title, description, alternates: { canonical: url }, openGraph: { type: "website", url, title: p.title, description, images: p.images.slice(0, 4).map((i) => ({ url: absUrl(i), alt: p.title })) } };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductDetail(params.slug);
  if (!product) notFound();
  const cat = isDemo ? null : await db.category.findUnique({ where: { slug: product.category.slug }, select: { id: true } });
  const [related, reviews] = await Promise.all([listRelated(product.id, cat?.id, 10), listReviews(product.id, 0, 10, { sort: "helpful" })]);

  const card = { id: product.id, title: product.title, slug: product.slug, image: product.image, price: product.price, originalPrice: product.originalPrice, discount: product.discount, rating: product.rating, reviewCount: product.reviewCount, badge: product.badge, soldCount: product.soldCount };

  const itemId = `SRZ-${String(product.id).padStart(5, "0")}`;
  const pageUrl = `${SITE_URL}/product/${product.slug}`;
  const crumbs = [{ name: "Home", url: `${SITE_URL}/` }, ...(product.category.parent ? [{ name: product.category.parent.name, url: `${SITE_URL}/search?category=${product.category.parent.slug}` }] : []), { name: product.category.name, url: `${SITE_URL}/search?category=${product.category.slug}` }, { name: product.title, url: pageUrl }];
  const schema = [
    {
      "@context": "https://schema.org", "@type": "Product", name: product.title, sku: itemId, url: pageUrl,
      image: product.images.slice(0, 6).map(absUrl), description: (product.description ?? product.title).slice(0, 5000),
      brand: { "@type": "Brand", name: product.seller.shopName },
      offers: { "@type": "Offer", url: pageUrl, priceCurrency: "BDT", price: (product.deal ? product.deal.dealPrice : product.price).toFixed(2), availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: product.seller.shopName } },
      ...(product.reviewCount > 0 && product.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(product.rating).toFixed(1), reviewCount: product.reviewCount } } : {}),
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })) },
  ];
  const keySpecs = product.specs.slice(0, 5);
  return (
    <div className="space-y-8 rounded-2xl bg-white p-4 md:p-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <nav aria-label="Breadcrumb" className="text-[12px] text-srizoni-muted">
        <Link href="/">Home</Link> ›{" "}
        {product.category.parent ? <><Link href={`/search?category=${product.category.parent.slug}`}>{product.category.parent.name}</Link> › </> : null}
        <Link href={`/search?category=${product.category.slug}`}>{product.category.name}</Link> › <span className="text-srizoni-ink">{product.title.slice(0, 40)}{product.title.length > 40 ? "…" : ""}</span>
      </nav>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-x-10">
        <div className="relative min-w-0 lg:col-start-1 lg:row-start-1">
          <ProductImageGallery images={product.images} title={product.title} />
          <WishlistButton product={card} className="absolute right-2 top-2 z-10 h-10 w-10" />
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"><ProductInfo product={product} /></div>
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24"><ReviewList slug={product.slug} initial={reviews} total={product.reviewCount} breakdown={product.ratingBreakdown} average={product.rating} /></section>
          <SellerCard seller={product.seller} starStore={!!product.starStore} />
        </div>
      </section>

      <section aria-labelledby="details-title" className="border-t border-[#eee] pt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="details-title" className="text-[20px] font-extrabold text-srizoni-ink">Product details</h2><SaveReport product={card} itemId={itemId} /></div>
        <dl className="grid gap-px overflow-hidden rounded-lg border border-[#eee] bg-[#eee] text-[13px] sm:grid-cols-2 lg:grid-cols-3">
          {keySpecs.map((s) => <div key={s.key} className="bg-srizoni-bg/60 px-4 py-3"><dt className="text-[12px] text-srizoni-muted">{s.key}</dt><dd className="mt-0.5 font-semibold text-srizoni-ink">{s.value}</dd></div>)}
          <div className="bg-srizoni-bg/60 px-4 py-3"><dt className="text-[12px] text-srizoni-muted">Item ID</dt><dd className="mt-0.5 font-semibold text-srizoni-ink">{itemId}<CopyId value={itemId} /></dd></div>
        </dl>
        <details className="group mt-3">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[13px] font-bold text-srizoni-ink">See all details and dimensions <ChevronDown size={15} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
          <div className="mt-3 grid gap-6 md:grid-cols-2">
            <div><h3 className="mb-2 text-[14px] font-extrabold">Description</h3><p className="whitespace-pre-line text-[14px] leading-7 text-srizoni-ink">{product.description ?? "No description provided."}</p></div>
            <div><h3 className="mb-2 text-[14px] font-extrabold">Specifications</h3>{product.specs.length ? <dl className="divide-y divide-[#eee] text-[13px]">{product.specs.map((s) => <div key={s.key} className="grid grid-cols-3 gap-3 py-2"><dt className="font-semibold text-srizoni-muted">{s.key}</dt><dd className="col-span-2">{s.value}</dd></div>)}</dl> : <p className="text-sm text-srizoni-muted">No specifications listed.</p>}</div>
          </div>
        </details>
      </section>

      {product.images.length ? (
        <section aria-label="Product photos" className="mx-auto max-w-2xl space-y-3">
          {product.images.map((src, i) => <div key={src} className="relative aspect-square overflow-hidden rounded-lg bg-srizoni-bg"><Image src={src} alt={`${product.title}, photo ${i + 1}`} fill sizes="(min-width:768px) 768px, 100vw" className="object-cover" unoptimized loading="lazy" /></div>)}
        </section>
      ) : null}

      <RelatedProducts products={related} moreHref={`/search?category=${product.category.slug}`} />
      <RecentlyViewed track={card} />
    </div>
  );
}
