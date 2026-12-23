"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { ShieldCheck } from "lucide-react";
import RatingStars from "@/components/ui/RatingStars";
import ReviewCard from "@/components/review/ReviewCard";
import { useToast } from "@/store/toastStore";
import { useUi } from "@/store/uiStore";
import type { ReviewData } from "@/types";

type Breakdown = Record<1 | 2 | 3 | 4 | 5, number>;
const SORTS = ["helpful", "newest", "highest", "lowest"] as const;

export default function ReviewList({ slug, initial, total, breakdown, average }: { slug: string; initial: ReviewData[]; total: number; breakdown?: Breakdown; average?: number }) {
  const { data: session } = useSession();
  const show = useToast((s) => s.show);
  const openSignIn = useUi((s) => s.openSignIn);
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [stars, setStars] = useState(0);
  const [sort, setSort] = useState<(typeof SORTS)[number]>("helpful");
  const [all, setAll] = useState(false);
  const shownTotal = stars && breakdown ? breakdown[stars as 1 | 2 | 3 | 4 | 5] : total;

  async function load(nextPage: number, nextStars: number, nextSort: string) {
    setBusy(true);
    const res = await fetch(`/api/products/${slug}/reviews?page=${nextPage}&sort=${nextSort}${nextStars ? `&stars=${nextStars}` : ""}`);
    setBusy(false);
    if (!res.ok) return show("Could not load reviews", "error");
    const data = (await res.json()) as { reviews: ReviewData[] };
    setItems((p) => (nextPage === 1 ? data.reviews : [...p, ...data.reviews]));
    setPage(nextPage);
  }
  const more = () => load(page + 1, stars, sort);
  function pick(nextStars: number, nextSort: (typeof SORTS)[number]) {
    setStars(nextStars);
    setSort(nextSort);
    load(1, nextStars, nextSort);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch(`/api/products/${slug}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, comment }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not post review", "error");
    show("Thanks for your review!");
    setComment("");
    window.location.reload();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id="reviews-title" className="text-[16px] font-extrabold text-srizoni-ink">{total} {total === 1 ? "review" : "reviews"}</h2>
        {average ? <span className="flex items-center gap-1.5 text-[14px]"><b className="text-[18px]">{average.toFixed(1)}</b><RatingStars rating={average} size="md" /></span> : null}
        <span className="inline-flex items-center gap-1.5 rounded bg-srizoni-green/10 px-2 py-1 text-[12px] font-bold text-srizoni-green"><ShieldCheck size={14} aria-hidden="true" /> All reviews are from verified purchases</span>
      </div>
      {total > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]" role="group" aria-label="Filter reviews">
          {([["helpful", "Recommended"], ["newest", "Most recent"]] as const).map(([v, l]) => (
            <button key={v} type="button" aria-pressed={sort === v} onClick={() => pick(stars, v)} className={`rounded-full border px-3 py-1 font-semibold ${sort === v ? "border-srizoni-ink bg-srizoni-ink text-white" : "border-[#ddd] bg-white text-srizoni-ink hover:border-srizoni-ink"}`}>{l}</button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-srizoni-muted">Stars
            <select value={stars} onChange={(e) => pick(Number(e.target.value), sort)} className="rounded-lg border border-[#ddd] bg-white px-2 py-1 text-srizoni-ink">
              <option value={0}>All</option>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{breakdown ? ` (${breakdown[n as 1 | 2 | 3 | 4 | 5]})` : ""}</option>)}
            </select>
          </label>
        </div>
      ) : null}
      <div>{(all ? items : items.slice(0, 4)).map((r) => <ReviewCard key={r.id} review={r} />)}</div>
      {items.length === 0 ? <p className="py-6 text-center text-sm text-srizoni-muted">{stars ? `No ${stars}-star reviews yet.` : "No reviews yet."}</p> : null}
      {!all && (items.length > 4 || items.length < shownTotal) ? <button type="button" onClick={() => setAll(true)} className="mt-3 rounded-full border border-srizoni-ink px-8 py-2 text-[13px] font-bold text-srizoni-ink hover:bg-srizoni-bg">See all reviews</button> : null}
            {all && items.length < shownTotal ? <button disabled={busy} onClick={more} className="mt-3 rounded-full border border-srizoni-navy px-6 py-2 text-[13px] font-semibold text-srizoni-navy hover:bg-srizoni-navy hover:text-white">Load more reviews</button> : null}
      <div id="write-review" className="mt-6 rounded-xl bg-srizoni-bg p-4">
        <h3 className="mb-2 text-sm font-bold">Write a review</h3>
        {session?.user ? (
          <form onSubmit={submit} className="space-y-3">
            <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)} className={`h-9 w-9 rounded-full text-sm font-bold ${n <= rating ? "bg-srizoni-orange text-white" : "bg-white text-srizoni-faint"}`}>{n}</button>
              ))}
            </div>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} rows={3} placeholder="Share your experience (only buyers can review)" className="w-full rounded-lg border border-[#ddd] p-3 text-sm outline-none focus:border-srizoni-navy" />
            <button disabled={busy} className="rounded-full bg-srizoni-orange px-6 py-2 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">Post review</button>
          </form>
        ) : (
          <button onClick={openSignIn} className="text-sm font-semibold underline">Sign in to write a review</button>
        )}
      </div>
    </div>
  );
}
