"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type FieldErrors = Record<string, string[] | undefined>;

/**
 * Where a customer tells us how they paid a bKash or Nagad order: the
 * transaction ID from the wallet's confirmation message, and the number they
 * paid from. Saved with POST /api/orders/[id]/payment; admin does the matching.
 */
export default function PaymentReferenceForm({
  orderId,
  initialReference,
  initialSender,
}: {
  orderId: string;
  initialReference: string | null;
  initialSender: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    setSaved(false);

    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: String(form.get("reference") ?? ""),
          sender: String(form.get("sender") ?? ""),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save. Try again.");
        }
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

  const fieldError = (name: string) => fieldErrors[name]?.[0];

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="reference">
            Transaction ID
          </label>
          <input
            className="portal-form__input"
            id="reference"
            name="reference"
            autoComplete="off"
            maxLength={40}
            defaultValue={initialReference ?? ""}
            required
          />
          {fieldError("reference") ? <p className="portal-form__hint is-error">{fieldError("reference")}</p> : null}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="sender">
            Number you paid from
          </label>
          <input
            className="portal-form__input"
            id="sender"
            name="sender"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={14}
            placeholder="01712345678"
            defaultValue={initialSender ?? ""}
            required
          />
          {fieldError("sender") ? <p className="portal-form__hint is-error">{fieldError("sender")}</p> : null}
        </div>
      </div>

      {error ? (
        <p className="portal-form__hint is-error" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="portal-form__hint" role="status">
          Saved. We will check it against our statement and confirm your order.
        </p>
      ) : null}

      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : initialReference ? "Update payment details" : "Send payment details"}
        </button>
      </div>
    </form>
  );
}
