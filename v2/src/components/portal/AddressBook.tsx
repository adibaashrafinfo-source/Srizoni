"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";
import { DIVISIONS, MAX_ADDRESSES, type SavedAddress } from "@/lib/address";

const field = "w-full rounded-lg border border-dash-line px-3 py-2 text-[14px] outline-none focus:border-dash-accent";
const blank = { label: "Home", fullName: "", phone: "", division: "Dhaka", district: "", address: "", isDefault: false };

export default function AddressBook({ initial }: { initial: SavedAddress[] }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  function open(a?: SavedAddress) {
    setF(a ? { label: a.label, fullName: a.fullName, phone: a.phone, division: a.division, district: a.district, address: a.address, isDefault: a.isDefault } : blank);
    setEditing(a ? a.id : "new");
  }
  async function call(url: string, method: string, body?: unknown, ok = "Saved") {
    setBusy(true);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { show(data.error ?? "Could not save", "error"); return false; }
    show(ok);
    setEditing(null);
    router.refresh();
    return true;
  }
  const save = (e: React.FormEvent) => { e.preventDefault(); return editing === "new" ? call("/api/account/addresses", "POST", f, "Address saved") : call(`/api/account/addresses/${editing}`, "PATCH", f, "Address updated"); };

  return (
    <div className="space-y-3">
      {initial.length === 0 && editing === null ? <p className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 text-[14px] text-dash-muted">No saved addresses yet.</p> : null}
      <ul className="grid gap-3 sm:grid-cols-2">
        {initial.map((a) => (
          <li key={a.id} className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 text-[13px]">
            <div className="mb-1 flex items-center gap-2"><strong className="text-[14px] text-dash-accent">{a.label}</strong>{a.isDefault ? <span className="rounded-full bg-srizoni-green/10 px-2 py-0.5 text-[11px] font-bold text-dash-success">Default</span> : null}</div>
            <p className="font-semibold">{a.fullName}</p>
            <p className="text-dash-muted">{a.phone}</p>
            <p className="mt-1">{[a.address, a.district, a.division].join(", ")}</p>
            <div className="mt-3 flex flex-wrap gap-3 font-semibold">
              <button type="button" onClick={() => open(a)} className="text-dash-accent underline">Edit</button>
              {!a.isDefault ? <button type="button" disabled={busy} onClick={() => call(`/api/account/addresses/${a.id}`, "PATCH", { isDefault: true }, "Default address changed")} className="text-dash-accent underline">Make default</button> : null}
              <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Delete the address "${a.label}"?`)) call(`/api/account/addresses/${a.id}`, "DELETE", undefined, "Address deleted"); }} className="text-dash-danger underline">Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {editing === null ? (
        initial.length < MAX_ADDRESSES ? <button type="button" onClick={() => open()} className="rounded-full bg-dash-cta px-5 py-2 text-[13px] font-bold text-dash-on-fill">+ Add new address</button> : <p className="text-[13px] text-dash-muted">You have saved {MAX_ADDRESSES} addresses, the maximum. Delete one to add another.</p>
      ) : (
        <form onSubmit={save} className="space-y-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
          <h2 className="font-bold">{editing === "new" ? "New address" : "Edit address"}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Name for this address</span><input className={field} value={f.label} onChange={set("label")} maxLength={40} placeholder="Home, Office…" /></label>
            <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Receiver's full name</span><input className={field} value={f.fullName} onChange={set("fullName")} autoComplete="name" /></label>
            <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Mobile number</span><input className={field} value={f.phone} onChange={set("phone")} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" /></label>
            <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Division</span><select className={field} value={f.division} onChange={set("division")}>{DIVISIONS.map((d) => <option key={d}>{d}</option>)}</select></label>
            <label className="sm:col-span-2"><span className="mb-1 block text-xs font-semibold text-dash-muted">District / area</span><input className={field} value={f.district} onChange={set("district")} /></label>
          </div>
          <label className="block"><span className="mb-1 block text-xs font-semibold text-dash-muted">Full address</span><textarea className={field} rows={2} value={f.address} onChange={set("address")} placeholder="House, road, area" /></label>
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={f.isDefault} onChange={set("isDefault")} className="accent-[#1B3A7D]" /> Use as my default address</label>
          <div className="flex gap-2">
            <button disabled={busy} className="rounded-full bg-dash-cta px-5 py-2 text-[13px] font-bold text-dash-on-fill disabled:opacity-60">Save address</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-dash-line px-5 py-2 text-[13px] font-semibold">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}
