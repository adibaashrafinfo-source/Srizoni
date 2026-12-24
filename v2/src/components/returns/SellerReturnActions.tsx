"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const inp = "w-full rounded-lg border border-dash-line bg-dash-surface px-3 py-2 text-[13px] outline-none focus:border-dash-accent";

export default function SellerReturnActions({ rma, status, resolution }: { rma: string; status: string; resolution: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"" | "approve" | "reject">("");
  const [note, setNote] = useState("");
  const [noReturn, setNoReturn] = useState(false);
  async function act(body: object, ok: string) {
    setBusy(true);
    const res = await fetch(`/api/seller/returns/${encodeURIComponent(rma)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not update the return", "error");
    show(ok); setMode(""); setNote("");
    router.refresh();
  }
  if (status === "shipped_back") return <button type="button" disabled={busy} onClick={() => act({ action: "receive" }, "Marked as received. Srizoni will refund the customer.")} className="rounded-full bg-srizoni-green px-5 py-2 text-[13px] font-bold text-white disabled:opacity-60">Item received</button>;
  if (status !== "requested") return null;
  return (
    <div className="space-y-2">
      {mode === "" ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMode("approve")} className="rounded-full bg-srizoni-green px-5 py-2 text-[13px] font-bold text-white">Approve</button>
          <button type="button" onClick={() => setMode("reject")} className="rounded-full border border-srizoni-pink px-5 py-2 text-[13px] font-bold text-dash-danger hover:bg-srizoni-pink hover:text-white">Decline</button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); act(mode === "approve" ? { action: "approve", returnRequired: !noReturn, note: note || undefined } : { action: "reject", note }, mode === "approve" ? "Return approved" : "Return declined"); }} className="space-y-2 rounded-xl bg-dash-subtle p-3">
          {mode === "approve" ? (
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={noReturn} onChange={(e) => setNoReturn(e.target.checked)} className="mt-0.5 accent-[#1B3A7D]" /><span><b>Refund without return</b><br /><span className="text-dash-muted">The customer keeps the item (good for cheap or damaged goods). The refund is paid straight away.</span></span></label>
          ) : null}
          <textarea className={inp} rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} aria-label={mode === "approve" ? "Message to the customer (optional)" : "Why are you declining"} placeholder={mode === "approve" ? `Message to the customer (optional). They will ship it back${resolution === "replacement" ? " and you send a replacement" : ""}.` : "Explain why you are declining (the customer can ask Srizoni to review)."} />
          <div className="flex gap-2">
            <button disabled={busy || (mode === "reject" && note.trim().length < 10)} className={`rounded-full px-5 py-2 text-[13px] font-bold text-white disabled:opacity-50 ${mode === "approve" ? "bg-srizoni-green" : "bg-srizoni-pink"}`}>{mode === "approve" ? "Confirm approval" : "Confirm decline"}</button>
            <button type="button" onClick={() => setMode("")} className="rounded-full border border-dash-line px-4 py-2 text-[13px] font-semibold">Back</button>
          </div>
        </form>
      )}
    </div>
  );
}
