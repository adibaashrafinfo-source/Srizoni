"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import ReviewCard from "@/components/review/ReviewCard";
import { useToast } from "@/store/toastStore";
import { useUi } from "@/store/uiStore";
import type { ReviewData } from "@/types";

export default function ReviewList({ slug, initial, total }: { slug: string; initial: ReviewData[]; total: number }) {
  const { data: session } = useSession();
  const show = useToast((s) => s.show);
  const openSignIn = useUi((s) => s.openSignIn);
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  async function more() {
    setBusy(true);
    const res = await fetch(`/api/products/${slug}/reviews?page=${page + 1}`);
    setBusy(false);
    if (!res.ok) return show("Could not load more reviews", "error");
    const data = (await res.json()) as { reviews: ReviewData[] };
    setItems((p) => [...p, ...data.reviews]);
    setPage((p) => p + 1);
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
      <div>{items.map((r) => <ReviewCard key={r.id} review={r} />)}</div>
      {items.length === 0 ? <p className="py-6 text-center text-sm text-srizoni-muted">No reviews yet.</p> : null}
      {items.length < total ? <button disabled={busy} onClick={more} className="mt-3 rounded-full border border-srizoni-navy px-6 py-2 text-[13px] font-semibold text-srizoni-navy hover:bg-srizoni-navy hover:text-white">Load more reviews</button> : null}
      <div className="mt-6 rounded-xl bg-srizoni-bg p-4">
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
