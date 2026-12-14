import ProductCard from "@/components/home/ProductCard";
import type { ProductCardData } from "@/lib/products";

/** Server-rendered grid + empty state for every listing page. */
export default function ProductResults({
  products,
  emptyText,
}: {
  products: ProductCardData[];
  emptyText: string;
}) {
  if (products.length === 0) {
    return <p className="empty-note">{emptyText}</p>;
  }
  return (
    <div className="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
