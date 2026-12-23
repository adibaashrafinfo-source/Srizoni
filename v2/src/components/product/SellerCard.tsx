import Link from "next/link";
import { Star } from "lucide-react";
import type { ProductDetail } from "@/types";

/** Who sells this: shop name, rating and a link to everything the shop has. */
export default function SellerCard({ seller, starStore }: { seller: ProductDetail["seller"]; starStore: boolean }) {
  return (
    <section aria-label="Seller" className="flex flex-wrap items-center gap-4 rounded-xl border border-[#eee] p-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-srizoni-orange to-srizoni-pink text-[22px] font-extrabold text-white" aria-hidden="true">{seller.shopName[0]?.toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-extrabold text-srizoni-ink">{seller.shopName}</p>
        <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-srizoni-muted">
          {seller.rating ? <span className="inline-flex items-center gap-0.5 font-bold text-srizoni-ink"><Star size={12} className="fill-srizoni-orange text-srizoni-orange" aria-hidden="true" />{seller.rating.toFixed(1)}</span> : null}
          <span>{seller.itemCount} items</span>
          {starStore ? <span className="rounded bg-srizoni-green/10 px-1.5 py-0.5 font-bold text-srizoni-green">5 Star Store</span> : <span>Verified seller</span>}
        </p>
      </div>
      <Link href={`/search?seller=${seller.slug}`} className="rounded-full border border-srizoni-ink px-5 py-2 text-[13px] font-bold text-srizoni-ink hover:bg-srizoni-bg hover:text-srizoni-ink">Shop all items ({seller.itemCount})</Link>
    </section>
  );
}
