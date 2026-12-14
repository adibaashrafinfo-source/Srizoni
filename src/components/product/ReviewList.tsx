"use client";

import { useMemo, useState } from "react";

export type ReviewItem = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  customerName: string;
};

/**
 * Reviews list with a star filter — layout-spec.md section 3.
 * Filter chips show how many reviews each star level has, so a shopper can
 * jump straight to the 1★ reviews before buying.
 *
 * TODO(schema): the spec asks for review photo thumbnails, but Review has no
 * image relation in prisma/schema.prisma. Add a ReviewImage table (mirroring
 * ProductImage) and render a thumbnail strip per review here.
 */
type Filter = 0 | 5 | 4 | 3 | 2 | 1; // 0 = all

const FILTERS: Filter[] = [0, 5, 4, 3, 2, 1];

export default function ReviewList({ reviews }: { reviews: ReviewItem[] }) {
  const [filter, setFilter] = useState<Filter>(0);

  const counts = useMemo(() => {
    const byStar: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviews) byStar[r.rating] = (byStar[r.rating] ?? 0) + 1;
    return byStar;
  }, [reviews]);

  if (reviews.length === 0) {
    return <p className="muted-note">No reviews yet. Be the first to review this product.</p>;
  }

  const visible = filter === 0 ? reviews : reviews.filter((r) => r.rating === filter);

  return (
    <div className="reviews-block">
      <div className="filter-chips" role="group" aria-label="Filter reviews by rating">
        {FILTERS.map((f) => {
          const count = f === 0 ? reviews.length : counts[f];
          const label = f === 0 ? "All" : `${f}★`;
          return (
            <button
              key={f}
              type="button"
              className={`filter-chip${filter === f ? " filter-chip--active" : ""}`}
              aria-pressed={filter === f}
              disabled={count === 0 && f !== 0}
              onClick={() => setFilter(f)}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="muted-note">No {filter}★ reviews yet.</p>
      ) : (
        <ul className="reviews">
          {visible.map((r) => (
            <li key={r.id} className="review">
              <div className="review__head">
                <span className="review__stars" aria-hidden="true">
                  {"★".repeat(r.rating)}
                  <span className="review__stars-empty">{"★".repeat(5 - r.rating)}</span>
                </span>
                <span className="sr-only">{r.rating} out of 5</span>
                <span className="review__author">{r.customerName}</span>
                <span className="review__date">{r.createdAt}</span>
              </div>
              {r.comment && <p className="review__comment">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
