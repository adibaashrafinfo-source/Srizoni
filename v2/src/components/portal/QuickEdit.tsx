"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

/** Price and stock edited right in the seller's product list; Save shows only once something changed. */
export default function QuickEdit({ id, title, price, stock, original }: { id: number; title: string; price: number; stock: number; original: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [p, setP] = useState(String(price));
  const [s, setS] = useState(String(stock));
  const [busy, setBusy] = useState(false);
  const dirty = Number(p) !== price || Number(s) !== stock;
  async function save() {
    setBusy(true);
    const body: Record<string, number> = {};
    if (Number(p) !== price) body.price = Number(p);
    if (Number(s) !== stock) body.stockQuantity = Number(s);
    const res = await fetch(`/api/seller/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not save", "error");
    show("Saved");
    router.refresh();
  }
  const inp = "h-9 rounded-xl border border-dash-line bg-dash-surface px-2 text-right text-[13px] outline-none focus:border-dash-accent max-md:h-11";
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
      <label className="flex items-center gap-1 text-[13px] font-semibold text-dash-muted">৳<input aria-label={`Price of ${title}`} type="number" min={1} max={original} step="0.01" value={p} onChange={(e) => setP(e.target.value)} className={`${inp} w-24`} /></label>
      <label className="flex items-center gap-1 text-[12px] text-dash-muted">Stock<input aria-label={`Stock of ${title}`} type="number" min={0} step={1} value={s} onChange={(e) => setS(e.target.value)} className={`${inp} w-20 ${Number(s) === 0 ? "border-dash-danger/50" : ""}`} /></label>
      {dirty ? <><button type="button" onClick={save} disabled={busy || !p || s === ""} className="inline-flex h-9 items-center rounded-xl bg-dash-accent px-3 text-[13px] font-bold text-dash-on-fill disabled:opacity-50 max-md:h-11">{busy ? "Saving…" : "Save"}</button><button type="button" onClick={() => { setP(String(price)); setS(String(stock)); }} className="h-9 rounded-xl px-2 text-[13px] font-semibold text-dash-muted hover:bg-dash-subtle max-md:h-11">Cancel</button></> : null}
    </div>
  );
}
