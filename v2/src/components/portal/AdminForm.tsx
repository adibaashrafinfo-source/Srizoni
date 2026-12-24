"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export type FieldDef = { name: string; label: string; type?: "text" | "number" | "datetime-local" | "select"; options?: { value: string; label: string }[]; placeholder?: string; required?: boolean; defaultValue?: string };

const iso = (v: string) => new Date(v).toISOString();

// Builders live here (not passed as props): a server page cannot hand functions to a client component.
const BUILDERS: Record<"promo" | "deal", (v: Record<string, string>) => object> = {
  promo: (v) => ({ code: v.code, discountType: v.discountType, discountValue: Number(v.discountValue), minOrderAmount: Number(v.minOrderAmount || 0), maxUses: v.maxUses ? Number(v.maxUses) : null, expiresAt: v.expiresAt ? iso(v.expiresAt) : null }),
  deal: (v) => ({ productId: Number(v.productId), dealPrice: Number(v.dealPrice), totalStock: Number(v.totalStock), startTime: iso(v.startTime), endTime: iso(v.endTime) }),
};

/** Small generic create-form for admin pages; `kind` picks how the raw strings become the API's JSON. */
export default function AdminForm({ endpoint, fields, kind, submitLabel, title }: { endpoint: string; fields: FieldDef[]; kind: "promo" | "deal"; submitLabel: string; title?: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  // A <select> shows its first option, so the state must start on it too or the form would submit an empty value.
  const initial = () => Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? (f.type === "select" ? f.options?.[0]?.value ?? "" : "")]));
  const [v, setV] = useState<Record<string, string>>(initial);
  const [busy, setBusy] = useState(false);
  const input = "h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-sm outline-none focus:border-dash-accent sm:h-10";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(BUILDERS[kind](v)) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not save", "error");
    show("Created");
    setV(initial());
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mb-5 grid gap-3 rounded-2xl border border-dash-line bg-dash-surface p-5 shadow-dash-xs sm:grid-cols-2 lg:grid-cols-3">
      {title ? <h2 className="text-[16px] font-bold sm:col-span-2 lg:col-span-3">{title}</h2> : null}
      {fields.map((f) => (
        <label key={f.name}>
          <span className="mb-1 block text-xs font-semibold text-dash-muted">{f.label}</span>
          {f.type === "select" ? (
            <select className={input} value={v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          ) : (
            <input className={input} type={f.type ?? "text"} step={f.type === "number" ? "any" : undefined} placeholder={f.placeholder} required={f.required} value={v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
          )}
        </label>
      ))}
      <div className="flex items-end"><button disabled={busy} className="inline-flex h-11 items-center rounded-xl bg-dash-cta px-6 text-sm font-bold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-60 sm:h-10">{busy ? "Saving…" : submitLabel}</button></div>
    </form>
  );
}
