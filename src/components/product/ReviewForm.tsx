"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Write, change or remove your own review. Posts to /api/reviews, which checks
 * that you have received the product and keeps one review per product.
 */
export default function ReviewForm({
  productId,
  initial,
  maxLength,
}: {
  productId: string;
  initial: { rating: number; comment: string; isHidden: boolean } | null;
  maxLength: number;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldError(null);
    setSaved(false);
    if (rating < 1) {
      setFieldError("Choose 1 to 5 stars.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, ...(comment.trim() ? { comment } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = data.error && typeof data.error === "object" ? data.error.fieldErrors : null;
        if (fields?.rating?.[0]) setFieldError(fields.rating[0]);
        else if (fields?.comment?.[0]) setError(fields.comment[0]);
        else setError(typeof data.error === "string" ? data.error : "Could not save your review.");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not remove your review.");
        return;
      }
      setRating(0);
      setComment("");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="portal-form review-form" onSubmit={save} noValidate>
      <h3 className="review-form__title">{initial ? "Your review" : "Write a review"}</h3>
      {initial?.isHidden ? (
        <p className="portal-form__hint" role="status">
          This review is currently hidden by the store team, so other shoppers cannot see it.
        </p>
      ) : null}

      <fieldset className="portal-form__field star-picker">
        <legend className="portal-form__label">Your rating</legend>
        <div className="star-picker__row">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= rating ? "star-picker__star is-on" : "star-picker__star"}>
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="sr-only"
              />
              <span aria-hidden="true">★</span>
              <span className="sr-only">{n} out of 5</span>
            </label>
          ))}
        </div>
        {fieldError ? <p className="portal-form__hint is-error">{fieldError}</p> : null}
      </fieldset>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor={`review-comment-${productId}`}>
          Comment (optional)
        </label>
        <textarea
          className="portal-form__input"
          id={`review-comment-${productId}`}
          rows={4}
          maxLength={maxLength}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
        <p className="portal-form__hint">
          {comment.length} / {maxLength}
        </p>
      </div>

      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="portal-form__hint" role="status">
          Thanks, your review is saved.
        </p>
      ) : null}

      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : "Post review"}
        </button>
        {initial ? (
          <button type="button" className="btn btn--outline" onClick={remove} disabled={busy}>
            Remove my review
          </button>
        ) : null}
      </div>
    </form>
  );
}
