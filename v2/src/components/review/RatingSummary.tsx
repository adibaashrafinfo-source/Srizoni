import RatingStars from "@/components/ui/RatingStars";
import type { ProductDetail } from "@/types";

export default function RatingSummary({ product }: { product: ProductDetail }) {
  const total = product.reviewCount || Object.values(product.ratingBreakdown).reduce((a, b) => a + b, 0);
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="text-center sm:w-40">
        <div className="text-5xl font-extrabold text-srizoni-ink">{product.rating.toFixed(1)}</div>
        <RatingStars rating={product.rating} size="md" />
        <div className="mt-1 text-[12px] text-srizoni-muted">{total} reviews</div>
      </div>
      <div className="flex-1 space-y-1.5">
        {([5, 4, 3, 2, 1] as const).map((n) => {
          const c = product.ratingBreakdown[n];
          const pct = total ? (c / total) * 100 : 0;
          return (
            <div key={n} className="flex items-center gap-2 text-[12px]">
              <span className="w-12 shrink-0 whitespace-nowrap text-srizoni-muted">{n} star</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e5e7eb]"><div className="h-full rounded-full bg-srizoni-orange" style={{ width: `${pct}%` }} /></div>
              <span className="w-8 text-right text-srizoni-faint">{c}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
