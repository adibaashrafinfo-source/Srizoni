"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

const inp = "w-full rounded-lg border border-dash-line bg-dash-surface px-3 py-2 text-[13px] outline-none focus:border-dash-accent";

/** What the shopper can do next on a return: cancel, add the return tracking, or ask Srizoni to review a rejection. */
export default function ReturnActions({ rma, status, returnRequired }: { rma: string; status: string; returnRequired: boolean }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ courier: "", trackingNumber: "", note: "" });
  async function act(body: object, ok: string) {
    setBusy(true);
    const res = await fetch(`/api/returns/${encodeURIComponent(rma)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not update the return", "error");
    show(ok);
    router.refresh();
  }
  return (
    <div className="space-y-4">
      {status === "approved" && returnRequired ? (
        <form onSubmit={(e) => { e.preventDefault(); act({ action: "ship", courier: f.courier, trackingNumber: f.trackingNumber }, "Return tracking saved"); }} className="space-y-3 rounded-2xl bg-srizoni-blue/10 p-4">
          <p className="text-[14px] font-bold text-dash-ink">Send the item back</p>
          <ol className="list-decimal space-y-0.5 pl-5 text-[13px] text-dash-ink"><li>Pack the item with everything that came with it.</li><li>Write {rma} on the parcel.</li><li>Post it with any courier, then add the tracking number below.</li></ol>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-[12px] font-semibold">Courier<input className={inp} value={f.courier} onChange={(e) => setF({ ...f, courier: e.target.value })} maxLength={60} placeholder="Pathao, Sundarban, Steadfast…" /></label>
            <label className="text-[12px] font-semibold">Tracking number<input className={inp} value={f.trackingNumber} onChange={(e) => setF({ ...f, trackingNumber: e.target.value })} maxLength={60} /></label>
          </div>
          <button disabled={busy || f.courier.trim().length < 2 || f.trackingNumber.trim().length < 4} className="rounded-full bg-dash-accent px-5 py-2 text-[13px] font-bold text-dash-on-fill disabled:opacity-50">I have sent it</button>
        </form>
      ) : null}
      {status === "rejected" ? (
        <form onSubmit={(e) => { e.preventDefault(); act({ action: "escalate", note: f.note }, "Sent to Srizoni for review"); }} className="space-y-2 rounded-2xl bg-srizoni-gold/15 p-4">
          <p className="text-[14px] font-bold text-dash-ink">Disagree with the seller?</p>
          <p className="text-[13px] text-dash-ink">Ask Srizoni to review it. Our team reads both sides and decides within 3 days.</p>
          <textarea className={inp} rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={500} placeholder="Why do you think this return should be accepted?" aria-label="Why do you disagree" />
          <button disabled={busy || f.note.trim().length < 10} className="rounded-full bg-dash-accent px-5 py-2 text-[13px] font-bold text-dash-on-fill disabled:opacity-50">Ask Srizoni to review</button>
        </form>
      ) : null}
      {status === "requested" || status === "approved" ? <button type="button" disabled={busy} onClick={() => { if (window.confirm("Cancel this return request?")) act({ action: "cancel" }, "Return cancelled"); }} className="text-[13px] font-semibold text-dash-danger underline">Cancel this return</button> : null}
    </div>
  );
}
