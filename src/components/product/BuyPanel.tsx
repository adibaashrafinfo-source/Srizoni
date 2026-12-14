"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Option picker, quantity stepper and Add to Cart / Buy Now — layout-spec.md
 * section 3. "Add to Cart" is outline, "Buy Now" is filled, side by side.
 *
 * A product with options (for example Size) must have one chosen; the stock
 * limit and the quantity then follow that option. Both buttons post to
 * /api/cart. Add to Cart stays on the page and refreshes so the header badge
 * updates; Buy Now continues to checkout.
 */
export type OptionVariant = { id: string; value: string; stock: number };

export default function BuyPanel({
  productId,
  stock,
  variantOptionName,
  variants,
}: {
  productId: string;
  /** Product stock; used only when the product has no options. */
  stock: number;
  variantOptionName: string | null;
  variants: OptionVariant[];
}) {
  const hasOptions = Boolean(variantOptionName) && variants.length > 0;
  const firstInStock = variants.find((v) => v.stock > 0) ?? variants[0];
  const [selectedId, setSelectedId] = useState<string | null>(hasOptions ? firstInStock?.id ?? null : null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const selected = hasOptions ? variants.find((v) => v.id === selectedId) ?? null : null;
  const available = hasOptions ? selected?.stock ?? 0 : stock;
  const inStock = available > 0 && (!hasOptions || selected !== null);
  const max = Math.max(1, available);

  const clamp = (n: number) => Math.min(max, Math.max(1, n));
  const working = busy || pending;

  function chooseOption(id: string) {
    setSelectedId(id);
    setAdded(false);
    setError(null);
    const next = variants.find((v) => v.id === id);
    setQty((q) => Math.min(q, Math.max(1, next?.stock ?? 1)));
  }

  async function post(): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          quantity: qty,
          ...(hasOptions && selectedId ? { variantId: selectedId } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Could not add to cart.");
        return false;
      }
      return true;
    } catch {
      setError("Could not reach the server.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addToCart() {
    if (!(await post())) return;
    setAdded(true);
    // Refresh so the header cart badge picks up the new count.
    startTransition(() => router.refresh());
  }

  async function buyNow() {
    if (!(await post())) return;
    router.push("/checkout");
  }

  return (
    <div className="buypanel">
      {hasOptions && variantOptionName && (
        <div className="variant-picker" role="group" aria-label={`Choose ${variantOptionName.toLowerCase()}`}>
          <span className="buypanel__qty-label">Choose {variantOptionName.toLowerCase()}</span>
          <div className="variant-picker__options">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`filter-chip${selectedId === v.id ? " filter-chip--active" : ""}`}
                aria-pressed={selectedId === v.id}
                disabled={v.stock === 0}
                onClick={() => chooseOption(v.id)}
              >
                {v.value}
                {v.stock === 0 ? " (sold out)" : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="buypanel__qty">
        <span className="buypanel__qty-label" id="qty-label">
          Quantity
        </span>
        <div className="stepper" role="group" aria-labelledby="qty-label">
          <button
            type="button"
            className="stepper__btn"
            onClick={() => setQty((q) => clamp(q - 1))}
            disabled={!inStock || qty <= 1}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <input
            className="stepper__input"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={qty}
            disabled={!inStock}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (!Number.isNaN(n)) setQty(clamp(n));
            }}
            aria-label="Quantity"
          />
          <button
            type="button"
            className="stepper__btn"
            onClick={() => setQty((q) => clamp(q + 1))}
            disabled={!inStock || qty >= max}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        {inStock ? (
          <span className="buypanel__stock">{available} in stock</span>
        ) : (
          <span className="buypanel__stock buypanel__stock--out">
            {hasOptions && !selected ? "Choose an option" : "Out of stock"}
          </span>
        )}
      </div>

      <div className="buypanel__actions">
        <button
          type="button"
          className="btn btn--outline"
          onClick={addToCart}
          disabled={!inStock || working}
        >
          {added && !working ? "Added ✓" : "Add to Cart"}
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={buyNow}
          disabled={!inStock || working}
        >
          Buy Now
        </button>
      </div>

      {error && (
        <p className="buypanel__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
