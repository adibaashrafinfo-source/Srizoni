"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Switch one coupon on or off. Calls PATCH /api/admin/coupons/[id] with only { isActive }.
 * An off coupon is refused at the cart and at checkout; nothing else about it changes.
 */
export default function CouponActiveToggle({
  couponId,
  isActive,
  disabled = false,
}: {
  couponId: string;
  isActive: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/coupons/${couponId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not change the coupon.");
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
      <button type="button" className="btn btn--outline" onClick={toggle} disabled={disabled || busy}>
        {busy ? "Saving…" : isActive ? "Switch off" : "Switch on"}
      </button>
      {error ? (
        <p className="portal-form__hint is-error" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}
