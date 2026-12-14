"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PRODUCT_BADGES,
  PRODUCT_BADGE_LABELS,
  PRODUCT_CONDITIONS,
  PRODUCT_CONDITION_LABELS,
  type ProductBadge,
} from "@/lib/products";

/**
 * Add-product form, used by vendors and by admin.
 *
 * Vendor mode (no `vendors` prop): POSTs to /api/products, which takes vendorId
 * from the session — this form never sends one.
 * Admin mode (`vendors` given): shows a vendor picker and POSTs to
 * /api/admin/products with the chosen vendorId.
 *
 * Images are entered as URLs: either a path already served by this site
 * (/uploads/...) or an absolute https URL. There is no upload endpoint yet
 * (TODO: POST /api/uploads writing into /public/uploads, then swap the
 * textarea for a file input).
 *
 * Variants (size/colour with SKU and stock) are not in this form yet: a sold
 * variant needs cart and checkout support first, so it is a later phase.
 */

type FieldErrors = Record<string, string[] | undefined>;
type SpecRow = { label: string; value: string };
type VariantRow = { value: string; sku: string; stock: string };

const MAX_SPECS = 20;
const MAX_VARIANTS = 30;

/** Current values when editing an existing product (admin edit page). */
export type ProductFormInitial = {
  title: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  categoryId: string | null;
  condition: string;
  badges: ProductBadge[];
  shippingFee: number;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  returnDays: number;
  warrantyText: string | null;
  images: string[];
  specs: SpecRow[];
  variantOptionName: string | null;
  variants: VariantRow[];
};

export default function ProductForm({
  categories,
  vendors,
  endpoint = "/api/products",
  method = "POST",
  successHref = "/vendor/products",
  cancelHref = "/vendor/products",
  initial,
}: {
  categories: { id: string; name: string }[];
  /** Admin create only: approved vendors the product can be listed under. */
  vendors?: { id: string; name: string }[];
  endpoint?: string;
  /** POST creates; PATCH updates the product at `endpoint`. */
  method?: "POST" | "PATCH";
  successHref?: string;
  cancelHref?: string;
  initial?: ProductFormInitial;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [specs, setSpecs] = useState<SpecRow[]>(initial?.specs ?? []);
  const [optionName, setOptionName] = useState(initial?.variantOptionName ?? "");
  const [variants, setVariants] = useState<VariantRow[]>(initial?.variants ?? []);
  const [badges, setBadges] = useState<ProductBadge[]>(initial?.badges ?? []);

  function toggleBadge(b: ProductBadge) {
    setBadges((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  }

  function updateVariant(i: number, key: keyof VariantRow, value: string) {
    setVariants((prev) => prev.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  }

  function updateSpec(i: number, key: keyof SpecRow, value: string) {
    setSpecs((prev) => prev.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});

    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const compareAt = text("compareAtPrice");
    const categoryId = text("categoryId");
    const warranty = text("warrantyText");
    const vendorId = text("vendorId");

    const payload = {
      ...(vendors ? { vendorId } : {}),
      title: text("title"),
      description: text("description"),
      // Number() at the boundary only; the API re-validates and hands a fixed
      // 2-decimal string to Prisma Decimal.
      price: Number(text("price")),
      ...(compareAt ? { compareAtPrice: Number(compareAt) } : {}),
      stock: Number(text("stock") || "0"),
      ...(categoryId ? { categoryId } : {}),
      images: text("images")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      condition: text("condition") || "NEW",
      badges,
      shippingFee: Number(text("shippingFee") || "0"),
      deliveryMinDays: Number(text("deliveryMinDays") || "3"),
      deliveryMaxDays: Number(text("deliveryMaxDays") || "5"),
      returnDays: Number(text("returnDays") || "0"),
      ...(warranty ? { warrantyText: warranty } : {}),
      specs: specs
        .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
        .filter((s) => s.label !== "" || s.value !== ""),
      // Options are sent only when rows were entered; the stock above is then
      // replaced by the sum of the option stocks on the server.
      ...(variants.some((v) => v.value.trim() !== "")
        ? {
            variantOptionName: optionName.trim(),
            variants: variants
              .filter((v) => v.value.trim() !== "")
              .map((v) => ({
                value: v.value.trim(),
                ...(v.sku.trim() ? { sku: v.sku.trim() } : {}),
                stock: Number(v.stock || "0"),
              })),
          }
        : {}),
    };

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401 || res.status === 403 || res.status === 409) {
        setError(typeof data.error === "string" ? data.error : "This product could not be saved.");
        return;
      }
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save the product.");
        }
        return;
      }

      router.push(successHref);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: string) => fieldErrors[name]?.[0];

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}

      {vendors ? (
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="vendorId">
            Vendor (store)
          </label>
          <select className="portal-form__input" id="vendorId" name="vendorId" defaultValue="" required>
            <option value="" disabled>
              Choose an approved vendor
            </option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          {fieldError("vendorId") ? <p className="portal-form__hint is-error">{fieldError("vendorId")}</p> : null}
        </div>
      ) : null}

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="title">
          Product title
        </label>
        <input className="portal-form__input" id="title" name="title" required minLength={3} defaultValue={initial?.title} />
        {fieldError("title") ? <p className="portal-form__hint is-error">{fieldError("title")}</p> : null}
      </div>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="description">
          Description
        </label>
        <textarea className="portal-form__input" id="description" name="description" rows={5} required minLength={10} defaultValue={initial?.description} />
        {fieldError("description") ? (
          <p className="portal-form__hint is-error">{fieldError("description")}</p>
        ) : null}
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="price">
            Price (BDT)
          </label>
          <input
            className="portal-form__input"
            id="price"
            name="price"
            type="number"
            min="1"
            step="0.01"
            required
            defaultValue={initial?.price}
          />
          {fieldError("price") ? <p className="portal-form__hint is-error">{fieldError("price")}</p> : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="compareAtPrice">
            Was price (optional)
          </label>
          <input className="portal-form__input" id="compareAtPrice" name="compareAtPrice" type="number" min="1" step="0.01" defaultValue={initial?.compareAtPrice ?? undefined} />
          <p className="portal-form__hint">Higher than the price — shows a deal badge and a struck-through was-price.</p>
          {fieldError("compareAtPrice") ? (
            <p className="portal-form__hint is-error">{fieldError("compareAtPrice")}</p>
          ) : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="stock">
            Stock
          </label>
          <input className="portal-form__input" id="stock" name="stock" type="number" min="0" step="1" defaultValue={initial?.stock ?? 0} required />
          {fieldError("stock") ? <p className="portal-form__hint is-error">{fieldError("stock")}</p> : null}
        </div>
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="categoryId">
            Category
          </label>
          <select className="portal-form__input" id="categoryId" name="categoryId" defaultValue={initial?.categoryId ?? ""}>
            <option value="">Uncategorised</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {fieldError("categoryId") ? <p className="portal-form__hint is-error">{fieldError("categoryId")}</p> : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="condition">
            Condition
          </label>
          <select className="portal-form__input" id="condition" name="condition" defaultValue={initial?.condition ?? "NEW"}>
            {PRODUCT_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {PRODUCT_CONDITION_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="portal-form__field badge-options">
        <legend className="portal-form__label">Badges (optional, up to {PRODUCT_BADGES.length})</legend>
        <div className="badge-options__list">
          {PRODUCT_BADGES.map((b) => (
            <label key={b} className="badge-options__item">
              <input type="checkbox" checked={badges.includes(b)} onChange={() => toggleBadge(b)} />
              <span>{PRODUCT_BADGE_LABELS[b]}</span>
            </label>
          ))}
        </div>
        {fieldError("badges") ? <p className="portal-form__hint is-error">{fieldError("badges")}</p> : null}
      </fieldset>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="shippingFee">
            Delivery fee (BDT)
          </label>
          <input className="portal-form__input" id="shippingFee" name="shippingFee" type="number" min="0" step="0.01" defaultValue={initial?.shippingFee ?? 0} />
          <p className="portal-form__hint">0 means free delivery.</p>
          {fieldError("shippingFee") ? <p className="portal-form__hint is-error">{fieldError("shippingFee")}</p> : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="deliveryMinDays">
            Delivery: fastest (days)
          </label>
          <input className="portal-form__input" id="deliveryMinDays" name="deliveryMinDays" type="number" min="1" max="60" step="1" defaultValue={initial?.deliveryMinDays ?? 3} />
          {fieldError("deliveryMinDays") ? (
            <p className="portal-form__hint is-error">{fieldError("deliveryMinDays")}</p>
          ) : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="deliveryMaxDays">
            Delivery: longest (days)
          </label>
          <input className="portal-form__input" id="deliveryMaxDays" name="deliveryMaxDays" type="number" min="1" max="60" step="1" defaultValue={initial?.deliveryMaxDays ?? 5} />
          {fieldError("deliveryMaxDays") ? (
            <p className="portal-form__hint is-error">{fieldError("deliveryMaxDays")}</p>
          ) : null}
        </div>
      </div>

      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="returnDays">
            Return window (days)
          </label>
          <input className="portal-form__input" id="returnDays" name="returnDays" type="number" min="0" max="365" step="1" defaultValue={initial?.returnDays ?? 7} />
          <p className="portal-form__hint">0 means no returns.</p>
          {fieldError("returnDays") ? <p className="portal-form__hint is-error">{fieldError("returnDays")}</p> : null}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="warrantyText">
            Warranty (optional)
          </label>
          <input className="portal-form__input" id="warrantyText" name="warrantyText" maxLength={191} placeholder="e.g. 1-year brand warranty" defaultValue={initial?.warrantyText ?? ""} />
          {fieldError("warrantyText") ? <p className="portal-form__hint is-error">{fieldError("warrantyText")}</p> : null}
        </div>
      </div>

      <fieldset className="portal-form__field variant-editor">
        <legend className="portal-form__label">Options with their own stock (optional, up to {MAX_VARIANTS})</legend>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="optionName">
            Option name
          </label>
          <input
            className="portal-form__input"
            id="optionName"
            value={optionName}
            maxLength={40}
            placeholder="e.g. Size or Colour"
            onChange={(e) => setOptionName(e.target.value)}
          />
          {fieldError("variantOptionName") ? (
            <p className="portal-form__hint is-error">{fieldError("variantOptionName")}</p>
          ) : null}
        </div>
        {variants.map((row, i) => (
          <div className="variant-editor__row" key={i}>
            <input
              className="portal-form__input"
              aria-label={`Option ${i + 1} value`}
              placeholder="Value, e.g. XL"
              maxLength={60}
              value={row.value}
              onChange={(e) => updateVariant(i, "value", e.target.value)}
            />
            <input
              className="portal-form__input"
              aria-label={`Option ${i + 1} SKU`}
              placeholder="SKU (optional)"
              maxLength={64}
              value={row.sku}
              onChange={(e) => updateVariant(i, "sku", e.target.value)}
            />
            <input
              className="portal-form__input"
              aria-label={`Option ${i + 1} stock`}
              type="number"
              min="0"
              step="1"
              value={row.stock}
              onChange={(e) => updateVariant(i, "stock", e.target.value)}
            />
            <button
              type="button"
              className="btn btn--text"
              onClick={() => setVariants((prev) => prev.filter((_, idx) => idx !== i))}
            >
              Remove
            </button>
          </div>
        ))}
        <p className="portal-form__hint">
          Each option is bought separately and has its own stock. Price is the same for every option. When you add options,
          the Stock field above is ignored.
        </p>
        {fieldError("variants") ? <p className="portal-form__hint is-error">{fieldError("variants")}</p> : null}
        <button
          type="button"
          className="btn btn--outline btn--small"
          disabled={variants.length >= MAX_VARIANTS}
          onClick={() => setVariants((prev) => [...prev, { value: "", sku: "", stock: "0" }])}
        >
          Add option
        </button>
      </fieldset>

      <fieldset className="portal-form__field spec-editor">
        <legend className="portal-form__label">Specifications (optional, up to {MAX_SPECS})</legend>
        {specs.map((row, i) => (
          <div className="spec-editor__row" key={i}>
            <input
              className="portal-form__input"
              aria-label={`Specification ${i + 1} name`}
              placeholder="Name, e.g. Battery"
              maxLength={80}
              value={row.label}
              onChange={(e) => updateSpec(i, "label", e.target.value)}
            />
            <input
              className="portal-form__input"
              aria-label={`Specification ${i + 1} value`}
              placeholder="Value, e.g. 500 mAh"
              maxLength={191}
              value={row.value}
              onChange={(e) => updateSpec(i, "value", e.target.value)}
            />
            <button
              type="button"
              className="btn btn--text"
              onClick={() => setSpecs((prev) => prev.filter((_, idx) => idx !== i))}
            >
              Remove
            </button>
          </div>
        ))}
        {fieldError("specs") ? <p className="portal-form__hint is-error">{fieldError("specs")}</p> : null}
        <button
          type="button"
          className="btn btn--outline btn--small"
          disabled={specs.length >= MAX_SPECS}
          onClick={() => setSpecs((prev) => [...prev, { label: "", value: "" }])}
        >
          Add specification
        </button>
      </fieldset>

      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="images">
          Image URLs
        </label>
        <textarea
          className="portal-form__input"
          id="images"
          name="images"
          rows={4}
          required
          defaultValue={initial?.images.join("\n")}
          placeholder={"/uploads/photos/my-product-1.webp\nhttps://example.com/my-product-2.jpg"}
        />
        <p className="portal-form__hint">
          One per line, first is the main image. File upload is not built yet, so paste a path already on this site or a full
          https URL.
        </p>
        {fieldError("images") ? <p className="portal-form__hint is-error">{fieldError("images")}</p> : null}
      </div>

      <div className="portal-form__actions">
        <button className="btn btn--primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : initial ? "Save changes" : "Save product"}
        </button>
        <button className="btn btn--outline" type="button" onClick={() => router.push(cancelHref)} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}
