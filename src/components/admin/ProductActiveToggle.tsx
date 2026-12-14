"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Show or hide one product on the storefront. Calls PATCH /api/admin/products/[id]
 * with only { isActive }. A hidden product returns 404 on its page and drops out of
 * every listing, the same as a product whose store is not approved.
 */
export default function ProductActiveToggle({
  productId,
  isActive,
  disabled = false,
}: {
  productId: string;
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
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not change the listing.");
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
      <span className={isActive ? "status-pill is-live" : "status-pill"}>{isActive ? "Live" : "Hidden"}</span>
      <button type="button" className="btn btn--outline" onClick={toggle} disabled={disabled || busy}>
        {busy ? "Saving…" : isActive ? "Hide" : "Show"}
      </button>
      {error ? (
        <p className="portal-form__hint is-error" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}
