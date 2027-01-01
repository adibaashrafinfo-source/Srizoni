"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";

type Product = { id: number; title: string; shop: string; variants: { id: number; type: string; name: string }[] };
const field = "mt-1 h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent";
const lab = "block text-[13px] font-semibold text-dash-ink";

/** Counting a seller's goods into a hub. `hubs` is empty for hub staff: it is always their own hub. */
export default function ReceiveStockForm({ api, hubs = [] }: { api: "/api/admin/stock" | "/api/hub/stock"; hubs?: { id: number; label: string }[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Product[] | null>(null);
  const [pid, setPid] = useState("");
  const [chosen, setChosen] = useState<Record<string, string>>({}); // one option per kind
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [hub, setHub] = useState(String(hubs[0]?.id ?? ""));
  const picked = found?.find((p) => String(p.id) === pid);
  const kinds = [...new Set(picked?.variants.map((v) => v.type) ?? [])];

  function pick(list: Product[], id: string) {
    setPid(id);
    const p = list.find((x) => String(x.id) === id);
    const only: Record<string, string> = {};
    for (const v of p?.variants ?? []) if (p!.variants.filter((x) => x.type === v.type).length === 1) only[v.type] = String(v.id);
    setChosen(only);
  }
  async function search() {
    if (q.trim().length < 2) return show("Type at least 2 letters", "error");
    setBusy(true);
    const res = await fetch(`/api/stock-products?q=${encodeURIComponent(q.trim())}`).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { products?: Product[]; error?: string } | null;
    if (!res?.ok || !data?.products) return show(data?.error ?? "Could not search", "error");
    setFound(data.products);
    pick(data.products, String(data.products[0]?.id ?? ""));
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setBusy(true);
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "receive", hubId: Number(hub) || 1, productId: picked.id, variantIds: kinds.map((k) => Number(chosen[k])).filter(Boolean), quantity: Number(qty), note: note || undefined }) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) return show(data?.error ?? "Could not save", "error");
    show(`Counted in: ${qty} x ${picked.title}`);
    setQty(""); setNote("");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <div className="flex items-end gap-2">
        <label className={`${lab} flex-1`}>Find the product
          <input className={field} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }} placeholder="Product name, SKU or shop" />
        </label>
        <button type="button" disabled={busy} onClick={search} className={btn("secondary")}>Search</button>
      </div>
      {found && !found.length ? <p className="text-[13px] text-dash-muted">No product matches that.</p> : null}
      {found?.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`${lab} sm:col-span-2`}>Product
            <select className={field} value={pid} onChange={(e) => pick(found, e.target.value)} required>{found.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.shop})</option>)}</select>
          </label>
          {kinds.map((k) => (
            <label key={k} className={lab}>{k}
              <select className={field} value={chosen[k] ?? ""} onChange={(e) => setChosen((c) => ({ ...c, [k]: e.target.value }))} required><option value="">Choose</option>{picked!.variants.filter((v) => v.type === k).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
            </label>
          ))}
          {hubs.length ? (
            <label className={lab}>Hub<select className={field} value={hub} onChange={(e) => setHub(e.target.value)} required>{hubs.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
          ) : null}
          <label className={lab}>How many came in<input className={field} type="number" min="1" step="1" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} required /></label>
          <label className={lab}>Note (optional)<input className={field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Brought in by the seller" /></label>
          <div className="sm:col-span-2"><button type="submit" disabled={busy || !picked} className={btn("primary")}>Add to stock</button></div>
        </div>
      ) : null}
    </form>
  );
}
