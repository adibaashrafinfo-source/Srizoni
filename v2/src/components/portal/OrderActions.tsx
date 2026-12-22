"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export default function OrderActions({ id, status, paymentStatus, courier, trackingNumber, estimatedDelivery }: { id: number; status: string; paymentStatus: string; courier?: string | null; trackingNumber?: string | null; estimatedDelivery?: string | null }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [track, setTrack] = useState(false);
  const [f, setF] = useState({ courier: courier ?? "", trackingNumber: trackingNumber ?? "", eta: estimatedDelivery?.slice(0, 10) ?? "", note: "" });
  async function patch(body: object) {
    setBusy(true);
    const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Update failed", "error");
    show("Saved");
    router.refresh();
  }
  async function saveTracking(e: React.FormEvent) {
    e.preventDefault();
    await patch({ courier: f.courier || null, trackingNumber: f.trackingNumber || null, estimatedDelivery: f.eta ? new Date(`${f.eta}T12:00:00+06:00`).toISOString() : null, ...(f.note.trim().length >= 2 ? { note: f.note.trim() } : {}) });
    setF((x) => ({ ...x, note: "" }));
  }
  const inp = "rounded-lg border border-[#ddd] px-2 py-1 text-[12px]";
  return (
    <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Order status" value={status} disabled={busy} onChange={(e) => patch({ status: e.target.value })} className="rounded-lg border border-[#ddd] px-2 py-1 text-[12px] capitalize">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      {paymentStatus === "pending" ? <button disabled={busy} onClick={() => patch({ paymentStatus: "paid" })} className="rounded-full bg-srizoni-green px-3 py-1 text-[12px] font-bold text-white disabled:opacity-50">Mark paid</button> : null}
      <button type="button" onClick={() => setTrack((v) => !v)} aria-expanded={track} className="rounded-full border border-srizoni-navy px-3 py-1 text-[12px] font-bold text-srizoni-navy">Tracking</button>
    </div>
    {track ? (
      <form onSubmit={saveTracking} className="grid gap-2 rounded-xl bg-srizoni-bg p-3 sm:grid-cols-2">
        <label className="text-[11px] font-semibold text-srizoni-muted">Courier<input className={`${inp} mt-0.5 w-full`} value={f.courier} onChange={(e) => setF({ ...f, courier: e.target.value })} maxLength={60} placeholder="Pathao, Steadfast, RedX…" /></label>
        <label className="text-[11px] font-semibold text-srizoni-muted">Tracking number<input className={`${inp} mt-0.5 w-full`} value={f.trackingNumber} onChange={(e) => setF({ ...f, trackingNumber: e.target.value })} maxLength={60} /></label>
        <label className="text-[11px] font-semibold text-srizoni-muted">Estimated delivery<input type="date" className={`${inp} mt-0.5 w-full`} value={f.eta} onChange={(e) => setF({ ...f, eta: e.target.value })} /></label>
        <label className="text-[11px] font-semibold text-srizoni-muted">Update for the customer (optional)<input className={`${inp} mt-0.5 w-full`} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} placeholder="Arrived at the Dhaka hub" /></label>
        <button disabled={busy} className="rounded-full bg-srizoni-navy px-4 py-1.5 text-[12px] font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Save tracking</button>
      </form>
    ) : null}
    </div>
  );
}
