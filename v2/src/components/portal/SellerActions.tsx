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
  const btn = "rounded-full px-3 py-1 text-[12px] font-bold disabled:opacity-50";
  return (
    <div className="space-y-2">
      <div className="font-bold capitalize">{status}</div>
      <div className="flex flex-wrap gap-2">
        {status !== "approved" ? <button disabled={busy} onClick={() => patch({ status: "approved" })} className={`${btn} bg-srizoni-green text-white`}>Approve</button> : null}
        {status !== "suspended" ? <button disabled={busy} onClick={() => patch({ status: "suspended" })} className={`${btn} bg-[#c0262d] text-white`}>Suspend</button> : null}
      </div>
      <div className="flex items-center gap-2">
        <input aria-label="Commission percent" type="number" min="0" max="50" step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} className="w-20 rounded-lg border border-[#ddd] px-2 py-1 text-[12px]" />
        <button disabled={busy} onClick={() => patch({ commissionRate: Number(rate) })} className={`${btn} border border-srizoni-navy text-srizoni-navy`}>Set %</button>
      </div>
    </div>
  );
}
