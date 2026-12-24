"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export default function SellerActions({ id, status, commission }: { id: number; status: string; commission: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [rate, setRate] = useState(String(commission));
  const [busy, setBusy] = useState(false);
  async function patch(body: object) {
    setBusy(true);
    const res = await fetch(`/api/admin/sellers/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) return show("Update failed", "error");
    show("Saved");
    router.refresh();
  }
  const btn = "inline-flex h-9 items-center rounded-xl px-3 text-[13px] font-bold disabled:opacity-50 max-md:h-11";
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
      {status !== "approved" ? <button disabled={busy} onClick={() => patch({ status: "approved" })} className={`${btn} bg-dash-success text-dash-on-fill`}>Approve</button> : null}
      {status !== "suspended" ? <button disabled={busy} onClick={() => patch({ status: "suspended" })} className={`${btn} border border-dash-danger/30 text-dash-danger hover:bg-dash-danger-soft`}>Suspend</button> : null}
      <span className="flex items-center gap-1">
        <input aria-label="Commission percent" type="number" min="0" max="50" step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} className="h-9 w-16 rounded-xl border border-dash-line px-2 text-[13px] max-md:h-11" />
        <button disabled={busy} onClick={() => patch({ commissionRate: Number(rate) })} className={`${btn} border border-dash-line text-dash-ink hover:bg-dash-subtle`}>Set %</button>
      </span>
    </div>
  );
}
