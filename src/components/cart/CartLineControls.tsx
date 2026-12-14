"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Quantity stepper + remove link for one cart line.
 * Mutates through /api/cart, then refreshes the server component so totals,
 * per-vendor subtotals and the header badge all re-derive from the database
 * rather than being recomputed in two places.
 */
export default function CartLineControls({
  productId,
  variantId,
  quantity,
  stock,
}: {
  productId: string;
  /** The chosen option of a product with options; null otherwise. */
  variantId: string | null;
  quantity: number;
  stock: number;
}) {
  // Identifies this exact line: product plus option (when there is one).
  const line = variantId ? { productId, variantId } : { productId };
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const working = busy || pending;

  async function send(method: "PATCH" | "DELETE", body: object) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not update cart.");
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  const setQty = (q: number) => send("PATCH", { ...line, quantity: q });

  return (
    <div className="cartline__controls">
      <div className="stepper" role="group" aria-label="Quantity">
        <button
          type="button"
          className="stepper__btn"
          onClick={() => setQty(quantity - 1)}
          disabled={working || quantity <= 1}
          aria-label="Decrease quantity"
        >
          −
        </button>
        <span className="stepper__value" aria-live="polite">
          {quantity}
        </span>
        <button
          type="button"
          className="stepper__btn"
          onClick={() => setQty(quantity + 1)}
          disabled={working || quantity >= stock}
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>

      <button
        type="button"
        className="btn btn--text cartline__remove"
        onClick={() => send("DELETE", line)}
        disabled={working}
      >
        Remove
      </button>

      {error && <span className="cartline__error">{error}</span>}
    </div>
  );
}
