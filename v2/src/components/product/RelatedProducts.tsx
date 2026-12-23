import Link from "next/link";
import ProductGrid from "@/components/product/ProductGrid";
import type { ProductCardData } from "@/types";

export default function RelatedProducts({ products, moreHref }: { products: ProductCardData[]; moreHref?: string }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby="related-title">
      <h2 id="related-title" className="mb-4 text-[20px] font-extrabold text-srizoni-ink">Explore your interests</h2>
      <ProductGrid products={products} />
      {moreHref ? <div className="mt-6 text-center"><Link href={moreHref} className="inline-flex rounded-full bg-srizoni-orange px-12 py-3 text-sm font-extrabold text-white hover:bg-srizoni-orange-dark hover:text-white">View more</Link></div> : null}
    </section>
  );
}
