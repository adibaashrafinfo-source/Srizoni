import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductImageGallery from "@/components/product/ProductImageGallery";
import ProductInfo from "@/components/product/ProductInfo";
import RelatedProducts from "@/components/product/RelatedProducts";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import WishlistButton from "@/components/product/WishlistButton";
import T from "@/components/layout/T";
import RatingSummary from "@/components/review/RatingSummary";
import ReviewList from "@/components/review/ReviewList";
import { getProductDetail, listRelated, listReviews } from "@/lib/products";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductDetail(params.slug);
  return p ? { title: p.title, description: p.description?.slice(0, 160) } : { title: "Product not found" };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductDetail(params.slug);
  if (!product) notFound();
  const cat = isDemo ? null : await db.category.findUnique({ where: { slug: product.category.slug }, select: { id: true } });
  const [related, reviews] = await Promise.all([listRelated(product.id, cat?.id), listReviews(product.id)]);

  const card = { id: product.id, title: product.title, slug: product.slug, image: product.image, price: product.price, originalPrice: product.originalPrice, discount: product.discount, rating: product.rating, reviewCount: product.reviewCount, badge: product.badge, soldCount: product.soldCount };

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-[12px] text-srizoni-muted">
        <Link href="/">Home</Link> ›{" "}
        {product.category.parent ? <><Link href={`/search?category=${product.category.parent.slug}`}>{product.category.parent.name}</Link> › </> : null}
        <Link href={`/search?category=${product.category.slug}`}>{product.category.name}</Link>
      </nav>

      <section className="grid gap-6 rounded-2xl bg-white p-4 md:p-6 lg:grid-cols-2">
        <div className="relative">
          <ProductImageGallery images={product.images} title={product.title} />
          <WishlistButton product={card} className="absolute right-2 top-2 z-10 h-10 w-10" />
        </div>
        <ProductInfo product={product} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 md:p-6">
          <h2 className="mb-3 text-lg font-extrabold text-srizoni-navy"><T k="Description" /></h2>
          <p className="whitespace-pre-line text-[14px] leading-7 text-srizoni-ink">{product.description ?? "No description provided."}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 md:p-6">
          <h2 className="mb-3 text-lg font-extrabold text-srizoni-navy"><T k="Specifications" /></h2>
          {product.specs.length ? (
            <dl className="divide-y divide-[#eee] text-[13px]">
              {product.specs.map((s) => (
                <div key={s.key} className="grid grid-cols-3 gap-3 py-2"><dt className="font-semibold text-srizoni-muted">{s.key}</dt><dd className="col-span-2">{s.value}</dd></div>
              ))}
            </dl>
          ) : <p className="text-sm text-srizoni-muted">No specifications listed.</p>}
        </div>
      </section>

      <section id="reviews" className="rounded-2xl bg-white p-4 md:p-6">
        <h2 className="mb-4 text-lg font-extrabold text-srizoni-navy"><T k="Customer reviews" /></h2>
        <RatingSummary product={product} />
        <div className="mt-4 border-t border-[#eee] pt-2"><ReviewList slug={product.slug} initial={reviews} total={product.reviewCount} breakdown={product.ratingBreakdown} /></div>
      </section>

      <RelatedProducts products={related} />
      <RecentlyViewed track={card} />
    </div>
  );
}
