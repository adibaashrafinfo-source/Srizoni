import { Star } from "lucide-react";

const SIZES = { sm: 12, md: 16, lg: 22 } as const;

export default function RatingStars({ rating, size = "sm", showCount, count }: { rating: number; size?: keyof typeof SIZES; showCount?: boolean; count?: number }) {
  const px = SIZES[size];
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      <span className="flex gap-px">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={px} className={i <= Math.round(rating) ? "fill-srizoni-orange text-srizoni-orange" : "fill-[#ddd] text-[#ddd]"} aria-hidden />
        ))}
      </span>
      {showCount && count !== undefined ? <span className="text-[11px] text-srizoni-faint">{count.toLocaleString("en-IN")}</span> : null}
    </span>
  );
}
