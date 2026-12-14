import Link from "next/link";

/**
 * "Sold by" store card — layout-spec.md section 3 (vendor name + link to the
 * store page). Only approved vendors reach this card; the product page checks
 * that before rendering.
 */
export default function StoreCard({
  storeName,
  storeSlug,
  productCount,
}: {
  storeName: string;
  storeSlug: string;
  productCount: number;
}) {
  return (
    <section className="store-card" aria-label="Seller">
      <div className="store-card__avatar" aria-hidden="true">
        {storeName.charAt(0).toUpperCase()}
      </div>
      <div className="store-card__body">
        <p className="store-card__name">{storeName}</p>
        <p className="store-card__meta">
          {productCount === 1 ? "1 product" : `${productCount} products`}
        </p>
      </div>
      <Link href={`/store/${storeSlug}`} className="btn btn--outline btn--small">
        Visit store
      </Link>
    </section>
  );
}
