"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { REASONS, RESOLUTIONS } from "@/lib/returns";
import { useToast } from "@/store/toastStore";

export default function ReturnForm({ orderItemId, max }: { orderItemId: number; max: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState({ quantity: 1, reason: "", resolution: "refund", details: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.reason) return setError("Choose a reason.");
    setError(""); setBusy(true);
    const res = await fetch("/api/returns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderItemId, ...f }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; rma?: string };
    if (!res.ok || !data.rma) return setError(data.error ?? "Could not send your request.");
    show("Return requested. The seller has been notified.");
    router.push(`/account/returns/${data.rma}`);
  }
  const card = "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-[14px]";
  return (
    <form onSubmit={submit} className="space-y-5">
      {max > 1 ? (
        <label className="block"><span className="mb-1 block text-[13px] font-bold">How many do you want to return?</span>
          <select value={f.quantity} onChange={(e) => setF({ ...f, quantity: Number(e.target.value) })} className="rounded-xl border border-dash-line bg-dash-surface px-3 py-2.5 text-sm">{Array.from({ length: max }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </label>
      ) : null}
      <fieldset>
        <legend className="mb-2 text-[13px] font-bold">What went wrong?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {REASONS.map((r) => (
            <label key={r.key} className={`${card} ${f.reason === r.key ? "border-dash-accent bg-srizoni-navy/5" : "border-dash-line bg-dash-surface"}`}>
              <input type="radio" name="reason" value={r.key} checked={f.reason === r.key} onChange={() => setF({ ...f, reason: r.key })} className="mt-1 accent-[#1B3A7D]" />
              <span><span className="block font-semibold">{r.label}</span><span className="text-[12px] text-dash-muted">{r.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[13px] font-bold">What would you like?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {RESOLUTIONS.map((r) => (
            <label key={r.key} className={`${card} ${f.resolution === r.key ? "border-dash-accent bg-srizoni-navy/5" : "border-dash-line bg-dash-surface"}`}>
              <input type="radio" name="resolution" value={r.key} checked={f.resolution === r.key} onChange={() => setF({ ...f, resolution: r.key })} className="mt-1 accent-[#1B3A7D]" />
              <span><span className="block font-semibold">{r.label}</span><span className="text-[12px] text-dash-muted">{r.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="mb-1 block text-[13px] font-bold">Tell the seller more</span>
        <textarea value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} rows={4} maxLength={1000} placeholder="What is wrong with the item? The more detail, the faster the seller can decide." className="w-full rounded-xl border border-dash-line bg-dash-surface p-3 text-sm outline-none focus:border-dash-accent" />
        <span className="text-[11px] text-dash-muted">{f.details.length}/1000</span>
      </label>
      {error ? <p role="alert" className="rounded-lg bg-srizoni-pink/10 px-3 py-2 text-[13px] font-semibold text-dash-danger">{error}</p> : null}
      <button disabled={busy} className="w-full rounded-full bg-dash-cta py-3.5 text-[15px] font-extrabold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-60 sm:w-auto sm:px-10">{busy ? "Sending…" : "Send return request"}</button>
    </form>
  );
}
