"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const inp = "w-full rounded-lg border border-dash-line bg-dash-surface px-3 py-2 text-[13px] outline-none focus:border-dash-accent";

export default function AdminReturnActions({ rma, status }: { rma: string; status: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  async function act(body: object, ok: string) {
    setBusy(true);
    const res = await fetch(`/api/admin/returns/${encodeURIComponent(rma)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not update the return", "error");
    show(ok); setText("");
    router.refresh();
  }
  if (status === "escalated") return (
    <div className="space-y-2">
      <textarea className={inp} rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Decision note for both sides" placeholder="Decision note (shown to the customer and the seller)" />
      <div className="flex flex-wrap gap-2">
        <button disabled={busy || text.trim().length < 5} onClick={() => act({ action: "approve", note: text }, "Return approved: the customer will ship it back")} className="rounded-full bg-srizoni-green px-5 py-2 text-[13px] font-bold text-white disabled:opacity-50">Side with the customer</button>
        <button disabled={busy || text.trim().length < 5} onClick={() => act({ action: "uphold", note: text }, "Seller's decision upheld")} className="rounded-full border border-srizoni-pink px-5 py-2 text-[13px] font-bold text-dash-danger hover:bg-srizoni-pink hover:text-white disabled:opacity-50">Uphold the seller</button>
      </div>
    </div>
  );
  if (status === "received") return (
    <form onSubmit={(e) => { e.preventDefault(); act({ action: "refund", reference: text }, "Refund recorded"); }} className="flex flex-wrap items-end gap-2">
      <label className="min-w-[220px] flex-1 text-[12px] font-semibold">Refund payment reference<input className={`${inp} mt-0.5`} value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="bKash/Nagad TrxID or bank reference" /></label>
      <button disabled={busy || text.trim().length < 4} className="rounded-xl bg-dash-success px-5 py-2 text-[13px] font-bold text-dash-on-fill disabled:opacity-50">Mark refunded</button>
    </form>
  );
  return null;
}
