"use client";
import { shrinkImage } from "@/lib/shrink-image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";
import { HERO_ARTWORK, HERO_THEMES, MAX_HERO_SLIDES, type FooterColumn, type SiteContent } from "@/lib/site-content";

const input = "w-full rounded-lg border border-dash-line px-3 py-2 text-sm outline-none focus:border-dash-accent";

function Field({ label, value, onChange, max = 60 }: { label: string; value: string; onChange: (v: string) => void; max?: number }) {
  return <label><span className="mb-1 block text-xs font-semibold text-dash-muted">{label}</span><input className={input} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} required /></label>;
}

export default function SiteContentForm({ initial, defaults }: { initial: SiteContent; defaults: SiteContent }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [c, setC] = useState<SiteContent>(initial);
  const [busy, setBusy] = useState(false);
  const [epoch, setEpoch] = useState(0); // remounts the uncontrolled footer boxes after a reset
  const a = c.announcement;
  const setA = (k: keyof SiteContent["announcement"], v: string) => setC({ ...c, announcement: { ...a, [k]: v } });

  const setSlide = (i: number, k: string, v: string) => setC({ ...c, hero: c.hero.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });
  async function uploadPicture(i: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const fd = new FormData();
    fd.append("file", await shrinkImage(file, 1920));
    const res = await fetch("/api/uploads", { method: "POST", body: fd });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !data.url) return show(data.error ?? "Upload failed", "error");
    const url = data.url;
    setC((p) => ({ ...p, hero: p.hero.map((s, j) => (j === i ? { ...s, image: url } : s)) }));
  }
  const setCol = (i: number, f: (col: FooterColumn) => FooterColumn) => setC({ ...c, footer: c.footer.map((col, j) => (j === i ? f(col) : col)) });
  // One link per line: "Label | /path"
  const toLines = (col: FooterColumn) => col.links.map((l) => `${l.label} | ${l.href}`).join("\n");
  const fromLines = (text: string): FooterColumn["links"] => text.split("\n").map((ln) => { const [label, ...rest] = ln.split("|"); return { label: (label ?? "").trim().slice(0, 40), href: rest.join("|").trim() }; }).filter((l) => l.label || l.href).slice(0, 8);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/site", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? "Could not save", "error");
    show("Storefront saved");
    router.refresh();
  }
  async function reset() {
    setBusy(true);
    const res = await fetch("/api/admin/site", { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return show("Could not reset", "error");
    setC(defaults);
    setEpoch((n) => n + 1);
    show("Back to the default text");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-5">
      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 text-base font-extrabold text-dash-ink">Top announcement bar</h2>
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
        <p className="mt-3 text-xs text-dash-muted">The free-shipping amount in this text is only a label. The real threshold used in the cart is set in the code.</p>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 text-base font-extrabold text-dash-ink">Green trust bar</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Heading" value={c.trust.title} onChange={(v) => setC({ ...c, trust: { ...c.trust, title: v } })} max={40} />
          {c.trust.items.map((t, i) => (
            <Field key={i} label={`Point ${i + 1}`} value={t} max={40} onChange={(v) => setC({ ...c, trust: { ...c.trust, items: c.trust.items.map((x, j) => (j === i ? v : x)) } })} />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 text-base font-extrabold text-dash-ink">Pay-later banner (home page)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title" value={c.payLater.title} onChange={(v) => setC({ ...c, payLater: { ...c.payLater, title: v } })} />
          <Field label="Payment chips (comma separated, up to 4)" value={c.payLater.methods.join(", ")} max={80}
            onChange={(v) => setC({ ...c, payLater: { ...c.payLater, methods: v.split(",").map((s) => s.trim().slice(0, 14)).filter(Boolean).slice(0, 4) } })} />
        </div>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-1 text-base font-extrabold text-dash-ink">Spin wheel</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.spinWheel.enabled} onChange={(e) => setC({ ...c, spinWheel: { enabled: e.target.checked } })} className="accent-[#1B3A7D]" /> Show the &quot;Spin to win&quot; popup to new shoppers</label>
        <p className="mt-1 text-xs text-dash-muted">Prizes and chances are set in the code (5%, 10%, 20%, ৳50 off, free shipping, try again). Each email or phone can spin once; every code works once and lasts 72 hours.</p>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-1 text-base font-extrabold text-dash-ink">Home page banner</h2>
        <p className="mb-3 text-xs text-dash-muted">Up to {MAX_HERO_SLIDES} slides. Pictures look best wide (3:1, for example 1920 × 640) with the person or item on the right. Links are a page on this site (like /search?category=fashion) or a full https:// address.</p>
        <div className="space-y-4">
          {c.hero.map((s, i) => (
            <div key={i} className="rounded-xl border border-dash-line shadow-dash-xs p-3">
              <div className="mb-2 flex items-center justify-between"><strong className="text-sm">Slide {i + 1}</strong>{c.hero.length > 1 ? <button type="button" onClick={() => setC({ ...c, hero: c.hero.filter((_, j) => j !== i) })} className="text-xs font-semibold text-dash-danger underline">Remove slide</button> : null}</div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Headline" value={s.title} onChange={(v) => setSlide(i, "title", v)} />
                <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Sub-line (optional)</span><input className={input} value={s.subtitle} maxLength={120} onChange={(e) => setSlide(i, "subtitle", e.target.value)} /></label>
                <Field label="Button text" value={s.cta} onChange={(v) => setSlide(i, "cta", v)} max={24} />
                <Field label="Button link" value={s.href} onChange={(v) => setSlide(i, "href", v)} max={200} />
                <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Colour</span><select className={input} value={s.theme} onChange={(e) => setSlide(i, "theme", e.target.value)}>{HERO_THEMES.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}</select></label>
                <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Picture</span><select className={input} value={s.image} onChange={(e) => setSlide(i, "image", e.target.value)}>
                  <option value="">None (colour only)</option>
                  {HERO_ARTWORK.map((a) => <option key={a} value={a}>{a.split("/").pop()!.replace(".webp", "")}</option>)}
                  {s.image && !HERO_ARTWORK.includes(s.image) ? <option value={s.image}>Uploaded picture</option> : null}
                </select></label>
                <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Or upload (max 2 MB)</span><input type="file" accept="image/jpeg,image/png,image/webp" className="w-full text-xs" onChange={(e) => uploadPicture(i, e)} /></label>
              </div>
            </div>
          ))}
        </div>
        {c.hero.length < MAX_HERO_SLIDES ? <button type="button" onClick={() => setC({ ...c, hero: [...c.hero, { title: "New offer", subtitle: "", cta: "Shop now", href: "/search", theme: "pink", image: "" }] })} className="mt-3 rounded-full border border-dash-accent px-4 py-1.5 text-xs font-bold text-dash-accent">+ Add slide</button> : null}
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-1 text-base font-extrabold text-dash-ink">Footer links</h2>
        <p className="mb-3 text-xs text-dash-muted">One link per line, written as <code>Label | /page</code>. Up to 8 links in each column.</p>
        <div className="grid gap-4 lg:grid-cols-3">
          {c.footer.map((col, i) => (
            <div key={`${epoch}-${i}`} className="space-y-2">
              <Field label={`Column ${i + 1} heading`} value={col.title} max={40} onChange={(v) => setCol(i, (x) => ({ ...x, title: v }))} />
              <label><span className="mb-1 block text-xs font-semibold text-dash-muted">Links</span>
                <textarea className={`${input} font-mono text-xs`} rows={6} defaultValue={toLines(col)} onChange={(e) => setCol(i, (x) => ({ ...x, links: fromLines(e.target.value) }))} />
              </label>
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap gap-3 rounded-2xl border border-dash-line bg-dash-surface/95 p-3 shadow-dash-lg backdrop-blur">
        <button disabled={busy} className="h-11 rounded-xl bg-dash-cta px-6 text-sm font-bold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-60">{busy ? "Saving…" : "Save changes"}</button>
        <button type="button" disabled={busy} onClick={reset} className="h-11 rounded-xl border border-dash-line px-6 text-sm font-bold text-dash-accent hover:bg-dash-subtle disabled:opacity-60">Reset to defaults</button>
      </div>
      </div>
      <Preview c={c} />
    </form>
  );
}

const THEME: Record<string, string> = { navy: "from-srizoni-navy to-srizoni-blue", orange: "from-srizoni-orange to-srizoni-pink", green: "from-srizoni-green to-srizoni-navy", pink: "from-srizoni-pink to-srizoni-orange" };

/** A small live picture of the shop's top area, redrawn as the admin types (nothing is saved until Save). */
function Preview({ c }: { c: SiteContent }) {
  const [i, setI] = useState(0);
  const n = Math.min(i, c.hero.length - 1);
  const s = c.hero[n];
  const a = c.announcement;
  return (
    <aside aria-label="Live preview" className="hidden xl:block">
      <div className="sticky top-24 space-y-2">
        <p className="text-[13px] font-semibold text-dash-muted">Live preview · not saved yet</p>
        <div className="overflow-hidden rounded-2xl border border-dash-line bg-srizoni-bg text-srizoni-ink shadow-dash-sm" aria-hidden="true">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-srizoni-navy px-3 py-2 text-[10px] text-white">
            <span><b className="text-srizoni-mint">{a.shipBold}</b> {a.shipRest}</span><span><b className="text-srizoni-gold">{a.adjustBold}</b> {a.adjustRest}</span>
            <span className="ml-auto flex gap-1"><span className="rounded-full border border-white/60 px-2 py-0.5">{a.sellLabel}</span><span className="rounded-full bg-srizoni-orange px-2 py-0.5 font-bold">{a.joinLabel}</span></span>
          </div>
          <div className="flex items-center gap-2 bg-white px-3 py-2"><span className="text-[13px] font-extrabold text-srizoni-navy">Srizoni</span><span className="h-6 flex-1 rounded-full border border-srizoni-navy/40" /></div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 bg-srizoni-green px-3 py-1.5 text-[10px] font-semibold text-white"><span>{c.trust.title}</span>{c.trust.items.map((t, k) => <span key={k}>· {t}</span>)}</div>
          <div className="p-3">
            {s ? (
              <div className={`relative flex min-h-[120px] overflow-hidden rounded-xl bg-gradient-to-r text-white ${THEME[s.theme] ?? THEME.navy}`}>
                {s.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover object-right" /> : null}
                {s.image ? <span className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/15 to-transparent" /> : null}
                <div className="relative max-w-[60%] p-3"><p className="text-[15px] font-extrabold leading-tight">{s.title}</p>{s.subtitle ? <p className="mt-0.5 text-[10px]">{s.subtitle}</p> : null}<span className="mt-2 inline-block rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-srizoni-navy">{s.cta}</span></div>
              </div>
            ) : null}
            <div className="mt-3 rounded-xl bg-white p-2.5 text-[11px]"><b>{c.payLater.title}</b> <span className="ml-1 inline-flex gap-1">{c.payLater.methods.map((m) => <span key={m} className="rounded bg-srizoni-bg px-1.5">{m}</span>)}</span></div>
          </div>
        </div>
        {c.hero.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">{c.hero.map((h, k) => <button key={k} type="button" onClick={() => setI(k)} aria-pressed={k === n} className={`h-9 rounded-xl px-3 text-[12px] font-semibold ${k === n ? "bg-dash-accent text-dash-on-fill" : "border border-dash-line hover:bg-dash-subtle"}`}>Slide {k + 1}</button>)}</div>
        ) : null}
      </div>
    </aside>
  );
}
