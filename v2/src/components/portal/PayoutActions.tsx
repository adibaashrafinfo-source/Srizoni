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
  return <button disabled={busy} onClick={go} className="inline-flex h-9 items-center rounded-xl bg-dash-cta px-4 text-[13px] font-bold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-50 max-md:h-11">Create payout</button>;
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
    <div className="flex flex-wrap items-center justify-end gap-2 md:justify-start">
      <select aria-label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)} className="h-9 rounded-xl border border-dash-line bg-dash-surface px-2 text-[13px] max-md:h-11">{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
      <input aria-label="Transaction reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction ID" maxLength={191} className="h-9 w-40 rounded-xl border border-dash-line px-2 text-[13px] max-md:h-11" />
      <button disabled={busy || reference.trim().length < 3} onClick={go} className="inline-flex h-9 items-center rounded-xl bg-dash-success px-3 text-[13px] font-bold text-dash-on-fill disabled:opacity-50 max-md:h-11">Mark paid</button>
    </div>
  );
}
