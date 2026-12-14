"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Hide or show one review. Calls PATCH /api/admin/reviews/[id] with { isHidden }.
 * A hidden review leaves the product page, the star average and the count; showing
 * it again puts it all back.
 */
export default function ReviewHideButton({ reviewId, isHidden }: { reviewId: string; isHidden: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: !isHidden }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not change the review.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="listing-toggle">
      <button type="button" className="btn btn--outline" onClick={toggle} disabled={busy}>
        {busy ? "Saving…" : isHidden ? "Show" : "Hide"}
      </button>
      {error ? (
        <p className="portal-form__hint is-error" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}
