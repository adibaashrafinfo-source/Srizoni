"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Cancels the customer's own unpaid order (POST /api/orders/[id]/cancel). Asks first, because it cannot be undone. */
export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Could not cancel. Try again.");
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
    <div>
      <button type="button" className="btn btn--outline" onClick={cancel} disabled={busy}>
        {busy ? "Cancelling…" : "Cancel order"}
      </button>
      {error ? (
        <p className="portal-form__hint is-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
