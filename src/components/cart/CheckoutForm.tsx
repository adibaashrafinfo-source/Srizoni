"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BD_MOBILE_MESSAGE, normaliseBdMobile } from "@/lib/phone";

/**
 * Checkout form — layout-spec.md section 5.
 * Step 1 shipping address, step 2 payment method radio cards, then a sticky
 * Place Order button. Posts to /api/checkout, which reads the line items from
 * the cart and the buyer from the session — never from this payload.
 */

const METHODS = [
  { value: "BKASH", label: "bKash", hint: "Pay from your bKash wallet. We verify the transaction before dispatch." },
  { value: "NAGAD", label: "Nagad", hint: "Pay from your Nagad wallet. We verify the transaction before dispatch." },
  { value: "COD", label: "Cash on Delivery", hint: "Pay the courier in cash when your order arrives." },
] as const;

export type CheckoutAddress = { id: string; label: string | null; name: string; phone: string; address: string; isDefault: boolean };

export default function CheckoutForm({
  defaultName,
  defaultPhone = "",
  totalLabel,
  previewNotice,
  savedAddresses = [],
  maxAddresses = 5,
}: {
  /** The person's saved addresses, default first. Choosing one fills the order's delivery details. */
  savedAddresses?: CheckoutAddress[];
  maxAddresses?: number;
  defaultName: string;
  /** The phone saved on the account, if any, so a returning customer does not retype it. */
  defaultPhone?: string;
  totalLabel: string;
  /** Set in preview mode (no database): orders can't be placed, so the button is disabled. */
  previewNotice?: string;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<string>("COD");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  // "new" = type an address; otherwise the id of the saved address chosen (the default one to begin with).
  const [choice, setChoice] = useState<string>(savedAddresses.find((a) => a.isDefault)?.id ?? savedAddresses[0]?.id ?? "new");
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [address, setAddress] = useState("");
  const [saveIt, setSaveIt] = useState(savedAddresses.length === 0);
  const chosen = savedAddresses.find((a) => a.id === choice) ?? null;
  const canSave = savedAddresses.length < maxAddresses;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (previewNotice) {
      setError(previewNotice);
      return;
    }
    setError(null);
    setFieldErrors({});

    const payload = {
      paymentMethod: method,
      shippingName: chosen ? chosen.name : name,
      shippingPhone: chosen ? chosen.phone : phone,
      shippingAddress: chosen ? chosen.address : address,
    };
    // Same rule the server applies (src/lib/phone.ts), so the message appears at once.
    // The server still checks, so this only saves a round trip.
    if (normaliseBdMobile(payload.shippingPhone) === null) {
      setFieldErrors({ shippingPhone: [BD_MOBILE_MESSAGE] });
      document.getElementById("shippingPhone")?.focus();
      return;
    }
    setBusy(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent("/checkout")}`);
        return;
      }
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          // The server's per-field messages, shown under the field they belong to.
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
          const first = ["shippingName", "shippingPhone", "shippingAddress"].find((f) => data.error.fieldErrors[f]?.length);
          if (first) document.getElementById(first)?.focus();
          return;
        }
        setError(typeof data.error === "string" ? data.error : "Could not place the order. Please check your details.");
        return;
      }
      // The order is placed; saving the address is a bonus, so a failure here is ignored.
      if (!chosen && saveIt && canSave) {
        await fetch("/api/account/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: payload.shippingName, phone: payload.shippingPhone, address: payload.shippingAddress }),
        }).catch(() => undefined);
      }
      router.push(`/checkout/confirmation?order=${encodeURIComponent(data.orderId)}`);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="checkout__form" onSubmit={submit}>
      <section className="checkout__step">
        <h2 className="checkout__step-title">
          <span className="checkout__step-num">1</span> Shipping address
        </h2>

        {savedAddresses.length > 0 && (
          <div className="addresspick" role="radiogroup" aria-label="Deliver to">
            {savedAddresses.map((a) => (
              <label key={a.id} className={`addresspick__card${choice === a.id ? " is-active" : ""}`}>
                <input type="radio" name="addressChoice" value={a.id} checked={choice === a.id} onChange={() => setChoice(a.id)} />
                <span className="addresspick__body">
                  <span className="addresspick__head">
                    <strong>{a.label || "Saved address"}</strong>
                    {a.isDefault ? <span className="address-card__badge">Default</span> : null}
                  </span>
                  <span className="addresspick__who">
                    {a.name} · {a.phone}
                  </span>
                  <span className="addresspick__text">{a.address}</span>
                </span>
              </label>
            ))}
            <label className={`addresspick__card${choice === "new" ? " is-active" : ""}`}>
              <input type="radio" name="addressChoice" value="new" checked={choice === "new"} onChange={() => setChoice("new")} />
              <span className="addresspick__body">
                <strong>Use a different address</strong>
              </span>
            </label>
            <p className="field__hint">
              <Link href="/account/addresses">Manage saved addresses</Link>
            </p>
          </div>
        )}

        {!chosen && (
          <>
        <div className="field">
          <label htmlFor="shippingName">Full name</label>
          <input id="shippingName" name="shippingName" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} aria-invalid={!!fieldErrors.shippingName} />
          {fieldErrors.shippingName?.[0] ? <p className="field__error">{fieldErrors.shippingName[0]}</p> : null}
        </div>

        <div className="field">
          <label htmlFor="shippingPhone">Phone number</label>
          <input
            id="shippingPhone"
            name="shippingPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            aria-invalid={!!fieldErrors.shippingPhone}
            aria-describedby="shippingPhone-help"
          />
          {fieldErrors.shippingPhone?.[0] ? (
            <p className="field__error" id="shippingPhone-help">
              {fieldErrors.shippingPhone[0]}
            </p>
          ) : (
            <p className="field__hint" id="shippingPhone-help">
              The courier calls this number before delivery.
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="shippingAddress">Full address</label>
          <textarea
            id="shippingAddress"
            name="shippingAddress"
            required
            minLength={5}
            rows={3}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House, road, area, district"
            aria-invalid={!!fieldErrors.shippingAddress}
          />
          {fieldErrors.shippingAddress?.[0] ? <p className="field__error">{fieldErrors.shippingAddress[0]}</p> : null}
        </div>

            {canSave && (
              <label className="addresspick__save">
                <input type="checkbox" checked={saveIt} onChange={(e) => setSaveIt(e.target.checked)} /> Save this address for next time
              </label>
            )}
          </>
        )}
      </section>

      <section className="checkout__step">
        <h2 className="checkout__step-title">
          <span className="checkout__step-num">2</span> Payment method
        </h2>

        <div className="paymethods" role="radiogroup" aria-label="Payment method">
          {METHODS.map((m) => (
            <label
              key={m.value}
              className={`paymethod${method === m.value ? " paymethod--active" : ""}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={method === m.value}
                onChange={() => setMethod(m.value)}
              />
              <span className="paymethod__body">
                <span className="paymethod__label">{m.label}</span>
                <span className="paymethod__hint">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {method !== "COD" && (
          <p className="checkout__note">
            {/* Matches CLAUDE.md: bKash/Nagad stay manual-verification until
                merchant credentials exist. */}
            Your order is placed now and marked pending verification. We confirm
            the payment manually before dispatch.
          </p>
        )}
      </section>

      {previewNotice && <p className="checkout__note">{previewNotice}</p>}

      {error && !previewNotice && (
        <p className="checkout__error" role="alert">
          {error}
        </p>
      )}

      <div className="checkout__submit">
        <button type="submit" className="btn btn--primary checkout__place" disabled={busy || !!previewNotice}>
          {previewNotice
            ? `Preview only · ${totalLabel}`
            : busy
              ? "Placing order…"
              : `Place Order · ${totalLabel}`}
        </button>
      </div>
    </form>
  );
}
