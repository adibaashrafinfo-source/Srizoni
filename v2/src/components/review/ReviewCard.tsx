import RatingStars from "@/components/ui/RatingStars";
import type { ReviewData } from "@/types";

const QUALITY = ["", "Very poor", "Poor", "Average", "Good", "Excellent"];

export default function ReviewCard({ review }: { review: ReviewData }) {
  return (
    <article className="border-b border-[#eee] py-4 last:border-0">
      <div className="flex items-center gap-2 text-[13px]">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-srizoni-navy text-[11px] font-bold text-white" aria-hidden="true">{review.userName[0]?.toUpperCase()}</span>
        <b>{review.userName}</b>
        <span className="text-srizoni-muted">in Bangladesh</span>
        <time dateTime={review.createdAt} className="text-srizoni-muted">on {new Date(review.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</time>
      </div>
      <div className="mt-1.5 flex items-center gap-2"><RatingStars rating={review.rating} size="md" /><span className="text-[12px] font-bold text-srizoni-orange">{QUALITY[review.rating]}</span></div>
      {review.comment ? <p className="mt-1.5 text-[13px] leading-6 text-srizoni-ink">{review.comment}</p> : null}
      {review.helpfulCount > 0 ? <p className="mt-1 text-[11px] text-srizoni-muted">{review.helpfulCount} found this helpful</p> : null}
    </article>
  );
}
