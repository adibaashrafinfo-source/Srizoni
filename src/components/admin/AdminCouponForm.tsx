"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Create or edit a coupon. Posts to /api/admin/coupons (new) or PATCHes
 * /api/admin/coupons/[id] (edit). The API validates everything again and is the
 * only place the rules live (src/lib/coupon-input.ts); this form only collects
 * values, turns empty optional boxes into "not sent", and shows the errors.
 */

export type CouponFormInitial = {
  code: string;
  description: string;
  discountType: "PERCENT" | "FIXED";
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  startsOn: string;
  endsOn: string;
  usageLimit: number | null;
  isActive: boolean;
  usedCount: number;
};

type FieldErrors = Record<string, string[] | undefined>;

export default function AdminCouponForm({
  endpoint,
  method,
  initial,
}: {
  endpoint: string;
  method: "POST" | "PATCH";
  initial?: CouponFormInitial;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [type, setType] = useState<"PERCENT" | "FIXED">(initial?.discountType ?? "PERCENT");
  const used = initial?.usedCount ?? 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});

    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const optNumber = (key: string) => (text(key) === "" ? {} : { [key]: Number(text(key)) });
    const optText = (key: string) => (text(key) === "" ? {} : { [key]: text(key) });

    const payload = {
      code: text("code"),
      ...optText("description"),
      discountType: type,
      value: Number(text("value")),
      ...optNumber("minSubtotal"),
      ...optNumber("maxDiscount"),
      ...optText("startsOn"),
      ...optText("endsOn"),
      ...optNumber("usageLimit"),
      isActive: form.get("isActive") === "on",
    };

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save the coupon.");
        }
        return;
      }
      router.push("/admin/coupons");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: string) => fieldErrors[name]?.[0];
  const err = (name: string) => (fieldError(name) ? <p className="portal-form__hint is-error">{fieldError(name)}</p> : null);

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="code">
            Code
          </label>
          <input
            className="portal-form__input"
            id="code"
            name="code"
            required
            maxLength={32}
            autoCapitalize="characters"
            defaultValue={initial?.code}
            readOnly={used > 0}
          />
          <p className="portal-form__hint">
            {used > 0
              ? "This coupon has been used, so its code is locked."
              : "What shoppers type in the cart, e.g. WELCOME10. Saved in capitals."}
          </p>
          {err("code")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="description">
            Note (optional)
          </label>
          <input className="portal-form__input" id="description" name="description" maxLength={120} defaultValue={initial?.description} />
          <p className="portal-form__hint">For your own reference; shoppers do not see it.</p>
          {err("description")}
        </div>
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="discountType">
            Discount type
          </label>
          <select
            className="portal-form__input"
            id="discountType"
            name="discountType"
            value={type}
            onChange={(e) => setType(e.target.value === "FIXED" ? "FIXED" : "PERCENT")}
          >
            <option value="PERCENT">Percentage off</option>
            <option value="FIXED">Fixed amount off</option>
          </select>
          {err("discountType")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="value">
            {type === "PERCENT" ? "Percent off (1–100)" : "Amount off (Taka)"}
          </label>
          <input
            className="portal-form__input"
            id="value"
            name="value"
            type="number"
            min="0.01"
            max={type === "PERCENT" ? 100 : undefined}
            step="0.01"
            required
            defaultValue={initial?.value}
          />
          {err("value")}
        </div>
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="minSubtotal">
            Minimum order (Taka, optional)
          </label>
          <input className="portal-form__input" id="minSubtotal" name="minSubtotal" type="number" min="0.01" step="0.01" defaultValue={initial?.minSubtotal ?? undefined} />
          <p className="portal-form__hint">The cart must reach this before the code works.</p>
          {err("minSubtotal")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="maxDiscount">
            Largest discount (Taka, optional)
          </label>
          <input className="portal-form__input" id="maxDiscount" name="maxDiscount" type="number" min="0.01" step="0.01" defaultValue={initial?.maxDiscount ?? undefined} />
          <p className="portal-form__hint">Caps the discount, mostly useful for percentage coupons.</p>
          {err("maxDiscount")}
        </div>
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="startsOn">
            First day (optional)
          </label>
          <input className="portal-form__input" id="startsOn" name="startsOn" type="date" defaultValue={initial?.startsOn} />
          {err("startsOn")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="endsOn">
            Last day (optional)
          </label>
          <input className="portal-form__input" id="endsOn" name="endsOn" type="date" defaultValue={initial?.endsOn} />
          <p className="portal-form__hint">Bangladesh time. The code works through the end of this day.</p>
          {err("endsOn")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="usageLimit">
            Total uses allowed (optional)
          </label>
          <input className="portal-form__input" id="usageLimit" name="usageLimit" type="number" min={Math.max(1, used)} step="1" defaultValue={initial?.usageLimit ?? undefined} />
          <p className="portal-form__hint">
            {used > 0 ? `Used ${used} so far. ` : ""}Empty means unlimited.
          </p>
          {err("usageLimit")}
        </div>
      </div>

      <div className="portal-form__field">
        <label className="badge-options__item">
          <input type="checkbox" name="isActive" defaultChecked={initial?.isActive ?? true} />
          Switched on (shoppers can use it)
        </label>
      </div>

      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : method === "POST" ? "Create coupon" : "Save changes"}
        </button>
        <Link className="btn btn--outline" href="/admin/coupons">
          Cancel
        </Link>
      </div>
    </form>
  );
}
