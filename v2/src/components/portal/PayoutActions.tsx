"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const METHODS = ["bKash", "Nagad", "Bank transfer"];

export function CreatePayoutButton({ sellerId }: { sellerId: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const res = await fetch("/api/admin/payouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sellerId }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not create payout", "error");
    show("Payout created");
    router.refresh();
  }
  return <button disabled={busy} onClick={go} className="rounded-full bg-srizoni-orange px-4 py-1.5 text-[12px] font-bold text-white disabled:opacity-50">Create payout</button>;
}

export function MarkPaidForm({ id }: { id: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [method, setMethod] = useState(METHODS[0]);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const res = await fetch(`/api/admin/payouts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ method, reference }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Update failed", "error");
    show("Marked as paid");
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-lg border border-[#ddd] px-2 py-1 text-[12px]">{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
      <input aria-label="Transaction reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction ID" maxLength={191} className="w-40 rounded-lg border border-[#ddd] px-2 py-1 text-[12px]" />
      <button disabled={busy || reference.trim().length < 3} onClick={go} className="rounded-full bg-srizoni-green px-3 py-1 text-[12px] font-bold text-white disabled:opacity-50">Mark paid</button>
    </div>
  );
}
