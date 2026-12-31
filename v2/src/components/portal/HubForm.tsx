"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { DIVISIONS } from "@/lib/address";
import { useToast } from "@/store/toastStore";

export type HubValues = { id?: number; name: string; parentId: number | null; division: string; district: string; address: string; phone: string | null; isActive: boolean };
const field = "mt-1 h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent";
const lab = "block text-[13px] font-semibold text-dash-ink";
const EMPTY: HubValues = { name: "", parentId: null, division: DIVISIONS[0], district: "", address: "", phone: "", isActive: true };

export default function HubForm({ hub, mains }: { hub?: HubValues; mains: { id: number; name: string }[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<HubValues>(hub ?? EMPTY);
  const text = (k: "name" | "district" | "address" | "phone") => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { id, ...body } = f;
    const res = await fetch(id ? `/api/admin/hubs/${id}` : "/api/admin/hubs", { method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, phone: body.phone || null }) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) return show(data?.error ?? "Could not save the hub", "error");
    show("Saved");
    if (!id) setF(EMPTY);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
      <label className={lab}>Hub name<input className={field} value={f.name} onChange={text("name")} required minLength={3} maxLength={80} placeholder="Bogura Hub" /></label>
      <label className={lab}>Sub-hub of
        <select className={field} value={f.parentId ?? ""} onChange={(e) => setF((x) => ({ ...x, parentId: Number(e.target.value) || null }))}>
          <option value="">None: this is a main hub</option>
          {mains.filter((m) => m.id !== f.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <label className={lab}>Division<select className={field} value={f.division} onChange={(e) => setF((x) => ({ ...x, division: e.target.value }))}>{DIVISIONS.map((d) => <option key={d}>{d}</option>)}</select></label>
      <label className={lab}>District or area<input className={field} value={f.district} onChange={text("district")} required minLength={2} maxLength={60} /></label>
      <label className={`${lab} sm:col-span-2`}>Address<input className={field} value={f.address} onChange={text("address")} required minLength={5} maxLength={300} /></label>
      <label className={lab}>Phone (optional)<input className={field} value={f.phone ?? ""} onChange={text("phone")} maxLength={20} inputMode="tel" /></label>
      <label className="flex items-center gap-2 self-end py-2.5 text-[13px] font-semibold"><input type="checkbox" checked={f.isActive} onChange={(e) => setF((x) => ({ ...x, isActive: e.target.checked }))} className="h-5 w-5" />Open: sellers can choose it</label>
      <button disabled={busy} className={`${btn("primary")} sm:col-span-2 sm:justify-self-start`}>{f.id ? "Save hub" : "Add hub"}</button>
    </form>
  );
}
