import ProductGrid from "@/components/product/ProductGrid";
import type { ProductCardData } from "@/types";

export default function RelatedProducts({ products }: { products: ProductCardData[] }) {
  if (!products.length) return null;
  return (
    <section aria-labelledby="related-title" className="rounded-2xl bg-white p-4 md:p-6">
      <h2 id="related-title" className="mb-4 text-lg font-extrabold text-srizoni-navy">You may also like</h2>
      <ProductGrid products={products} />
    </section>
  );
}
