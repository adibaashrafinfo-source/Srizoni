"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * The shop settings: wallet numbers customers pay to and the free-delivery amount.
 * Saves with PUT /api/admin/settings, which validates everything again.
 */
type Values = { bkash: string; nagad: string; freeOver: string };
type FieldErrors = Record<string, string[] | undefined>;

export default function PlatformSettingsForm({ initial, readOnly }: { initial: Values; readOnly: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    setFieldErrors({});
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          "pay.bkash.number": values.bkash,
          "pay.nagad.number": values.nagad,
          "delivery.freeOver": values.freeOver,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save the settings.");
        }
        return;
      }
      // Show the cleaned-up values the server stored (for example +88 removed).
      const s = data.settings ?? {};
      setValues({ bkash: s["pay.bkash.number"] ?? values.bkash, nagad: s["pay.nagad.number"] ?? values.nagad, freeOver: s["delivery.freeOver"] ?? values.freeOver });
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const err = (name: string) => (fieldErrors[name]?.[0] ? <p className="portal-form__hint is-error">{fieldErrors[name]?.[0]}</p> : null);

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="set-bkash">
            bKash number customers pay to
          </label>
          <input className="portal-form__input" id="set-bkash" type="tel" value={values.bkash} onChange={set("bkash")} readOnly={readOnly} placeholder="01712345678" />
          <p className="portal-form__hint">Empty hides the bKash instructions on the order page.</p>
          {err("pay.bkash.number")}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="set-nagad">
            Nagad number customers pay to
          </label>
          <input className="portal-form__input" id="set-nagad" type="tel" value={values.nagad} onChange={set("nagad")} readOnly={readOnly} placeholder="01712345678" />
          <p className="portal-form__hint">Empty hides the Nagad instructions on the order page.</p>
          {err("pay.nagad.number")}
        </div>
      </div>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="set-free">
          Free delivery when the order reaches (Taka)
        </label>
        <input className="portal-form__input" id="set-free" inputMode="decimal" value={values.freeOver} onChange={set("freeOver")} readOnly={readOnly} placeholder="e.g. 2000" />
        <p className="portal-form__hint">Judged after any coupon. Empty means delivery is never free.</p>
        {err("delivery.freeOver")}
      </div>

      {saved ? (
        <p className="portal-form__hint" role="status">
          Saved. Shoppers see the new values now.
        </p>
      ) : null}
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy || readOnly}>
          {busy ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
