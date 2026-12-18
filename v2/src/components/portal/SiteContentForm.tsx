"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";
import type { SiteContent } from "@/lib/site-content";

const input = "w-full rounded-lg border border-[#ddd] px-3 py-2 text-sm outline-none focus:border-srizoni-navy";

function Field({ label, value, onChange, max = 60 }: { label: string; value: string; onChange: (v: string) => void; max?: number }) {
  return <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{label}</span><input className={input} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} required /></label>;
}

export default function SiteContentForm({ initial, defaults }: { initial: SiteContent; defaults: SiteContent }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [c, setC] = useState<SiteContent>(initial);
  const [busy, setBusy] = useState(false);
  const a = c.announcement;
  const setA = (k: keyof SiteContent["announcement"], v: string) => setC({ ...c, announcement: { ...a, [k]: v } });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/site", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not save", "error");
    show("Storefront text saved");
    router.refresh();
  }
  async function reset() {
    setBusy(true);
    const res = await fetch("/api/admin/site", { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return show("Could not reset", "error");
    setC(defaults);
    show("Back to the default text");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <section className="rounded-2xl bg-white p-5">
        <h2 className="mb-3 text-base font-extrabold text-srizoni-navy">Top announcement bar</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Offer 1 — bold part" value={a.shipBold} onChange={(v) => setA("shipBold", v)} max={40} />
          <Field label="Offer 1 — rest of the line" value={a.shipRest} onChange={(v) => setA("shipRest", v)} />
          <Field label="Offer 2 — bold part" value={a.adjustBold} onChange={(v) => setA("adjustBold", v)} max={40} />
          <Field label="Offer 2 — rest of the line" value={a.adjustRest} onChange={(v) => setA("adjustRest", v)} />
          <Field label="App promo text" value={a.appText} onChange={(v) => setA("appText", v)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Outline button" value={a.sellLabel} onChange={(v) => setA("sellLabel", v)} max={30} />
            <Field label="Orange button" value={a.joinLabel} onChange={(v) => setA("joinLabel", v)} max={30} />
          </div>
        </div>
        <p className="mt-3 text-xs text-srizoni-muted">The free-shipping amount in this text is only a label. The real threshold used in the cart is set in the code.</p>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="mb-3 text-base font-extrabold text-srizoni-navy">Green trust bar</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Heading" value={c.trust.title} onChange={(v) => setC({ ...c, trust: { ...c.trust, title: v } })} max={40} />
          {c.trust.items.map((t, i) => (
            <Field key={i} label={`Point ${i + 1}`} value={t} max={40} onChange={(v) => setC({ ...c, trust: { ...c.trust, items: c.trust.items.map((x, j) => (j === i ? v : x)) } })} />
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5">
        <h2 className="mb-3 text-base font-extrabold text-srizoni-navy">Pay-later banner (home page)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title" value={c.payLater.title} onChange={(v) => setC({ ...c, payLater: { ...c.payLater, title: v } })} />
          <Field label="Payment chips (comma separated, up to 4)" value={c.payLater.methods.join(", ")} max={80}
            onChange={(v) => setC({ ...c, payLater: { ...c.payLater, methods: v.split(",").map((s) => s.trim().slice(0, 14)).filter(Boolean).slice(0, 4) } })} />
        </div>
      </section>

      <div className="flex gap-3">
        <button disabled={busy} className="rounded-full bg-srizoni-orange px-6 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Saving…" : "Save changes"}</button>
        <button type="button" disabled={busy} onClick={reset} className="rounded-full border border-srizoni-navy px-6 py-2.5 text-sm font-bold text-srizoni-navy hover:bg-srizoni-bg disabled:opacity-60">Reset to defaults</button>
      </div>
    </form>
  );
}
