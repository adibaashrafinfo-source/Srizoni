import RatingStars from "@/components/ui/RatingStars";
import type { ReviewData } from "@/types";

export default function ReviewCard({ review }: { review: ReviewData }) {
  return (
    <article className="border-b border-[#eee] py-4 last:border-0">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-srizoni-navy text-[12px] font-bold text-white">{review.userName[0]?.toUpperCase()}</span>
        <div>
          <div className="text-[13px] font-semibold">{review.userName}</div>
          <div className="flex items-center gap-2 text-[11px] text-srizoni-faint">
            <RatingStars rating={review.rating} />
            <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</time>
          </div>
        </div>
      </div>
      {review.comment ? <p className="mt-2 text-[13px] leading-6 text-srizoni-ink">{review.comment}</p> : null}
    </article>
  );
}
