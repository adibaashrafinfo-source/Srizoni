"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];

export default function OrderActions({ id, status, paymentStatus }: { id: number; status: string; paymentStatus: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  async function patch(body: object) {
    setBusy(true);
    const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Update failed", "error");
    show("Saved");
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Order status" value={status} disabled={busy} onChange={(e) => patch({ status: e.target.value })} className="rounded-lg border border-[#ddd] px-2 py-1 text-[12px] capitalize">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      {paymentStatus === "pending" ? <button disabled={busy} onClick={() => patch({ paymentStatus: "paid" })} className="rounded-full bg-srizoni-green px-3 py-1 text-[12px] font-bold text-white disabled:opacity-50">Mark paid</button> : null}
    </div>
  );
}
