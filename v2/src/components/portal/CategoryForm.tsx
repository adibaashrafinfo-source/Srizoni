"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";
import { CATEGORY_ICON_NAMES } from "@/lib/category-icons";

const input = "w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-srizoni-navy";

export default function CategoryForm({ parents }: { parents: { id: number; name: string }[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [v, setV] = useState({ name: "", icon: "", parentId: "", sortOrder: "0" });
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: v.name, icon: v.icon || undefined, parentId: v.parentId ? Number(v.parentId) : null, sortOrder: Number(v.sortOrder) || 0 }) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not save", "error");
    show("Category created");
    setV({ name: "", icon: "", parentId: "", sortOrder: "0" });
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="mb-5 grid gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
      <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Name</span><input className={input} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} required minLength={2} /></label>
      <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Parent (blank = top level)</span><select className={input} value={v.parentId} onChange={(e) => setV({ ...v, parentId: e.target.value })}><option value="">— Top level —</option>{parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Icon</span><select className={input} value={v.icon} onChange={(e) => setV({ ...v, icon: e.target.value })}><option value="">— Default —</option>{CATEGORY_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
      <div className="flex items-end gap-3"><label className="w-24"><span className="mb-1 block text-xs font-semibold text-dash-muted">Order</span><input className={input} type="number" min={0} value={v.sortOrder} onChange={(e) => setV({ ...v, sortOrder: e.target.value })} /></label><button disabled={busy} className="rounded-full bg-srizoni-orange px-6 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Saving…" : "Add"}</button></div>
    </form>
  );
}
