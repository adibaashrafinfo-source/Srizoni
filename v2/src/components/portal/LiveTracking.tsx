"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, CircleHelp, MapPin, PackageCheck, PackageOpen, ShoppingBag, Truck, XCircle } from "lucide-react";
import Link from "next/link";
import { STEPS, dhakaDay, dhakaTime, headline, type TrackingData } from "@/lib/tracking";
import { PARCEL_LABEL, type ParcelStatus } from "@/lib/delivery";

const ICON = { pending: ShoppingBag, confirmed: Check, processing: PackageOpen, shipped: Truck, delivered: PackageCheck } as const;
const fmt = dhakaTime;
const day = dhakaDay;
const FINAL = ["delivered", "cancelled", "returned"];

/** Live tracking card: a progress bar with the parcel on it, the courier and tracking number, and every update. It re-checks every 15 seconds while the order is still moving. */
export default function LiveTracking({ orderNumber, initial }: { orderNumber: string; initial: TrackingData }) {
  const [d, setD] = useState(initial);
  const [fresh, setFresh] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checkedAt, setCheckedAt] = useState(() => Date.now());
  const [, tick] = useState(0);
  const last = useRef(initial.updatedAt + initial.events.length);

  useEffect(() => {
    if (FINAL.includes(d.status)) return;
    const poll = async () => {
      if (document.hidden) return;
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}/tracking`, { cache: "no-store" }).catch(() => null);
      if (!res?.ok) return;
      const next = (await res.json()) as TrackingData;
      setCheckedAt(Date.now());
      const sig = next.updatedAt + next.events.length;
      if (sig !== last.current) { last.current = sig; setD(next); setFresh(true); setTimeout(() => setFresh(false), 4000); }
    };
    const t = setInterval(poll, 15_000);
    const onVis = () => { if (!document.hidden) poll(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [orderNumber, d.status]);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 10_000); return () => clearInterval(t); }, []);

  const closed = d.status === "cancelled" || d.status === "returned";
  const idx = Math.max(0, STEPS.findIndex((s) => s.key === d.status));
  const pct = closed ? 0 : (idx / (STEPS.length - 1)) * 100;
  const live = !FINAL.includes(d.status);
  const ago = Math.max(0, Math.round((Date.now() - checkedAt) / 1000));
  const feed = [...d.events].reverse();
  const copy = async () => {
    if (!d.trackingNumber) return;
    let done = false;
    try { await navigator.clipboard.writeText(d.trackingNumber); done = true; } catch {
      // Older browsers and non-secure pages: copy through a hidden field instead.
      const ta = document.createElement("textarea"); ta.value = d.trackingNumber; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); try { done = document.execCommand("copy"); } catch { done = false; } document.body.removeChild(ta);
    }
    if (done) { setCopied(true); setTimeout(() => setCopied(false), 1800); }
  };

  return (
    <section aria-label="Order tracking" className="overflow-hidden rounded-3xl border border-dash-line bg-dash-surface shadow-dash-xs">
      <div className={`px-5 pb-5 pt-5 text-white md:px-7 ${closed ? "bg-gradient-to-r from-srizoni-muted to-srizoni-ink" : "bg-gradient-to-r from-srizoni-navy to-srizoni-blue"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest ${live ? "bg-dash-surface/15 text-white" : "bg-dash-surface/15 text-white/90"}`}>
            {live ? <span className="relative flex h-2 w-2" aria-hidden="true"><span className="absolute inline-flex h-full w-full rounded-full bg-srizoni-mint opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-srizoni-mint" /></span> : null}
            {live ? "Live tracking" : "Final status"}
          </span>
          {live ? <span className="text-[11px] text-white/85" aria-live="polite">{fresh ? "Just updated" : `Checked ${ago < 10 ? "just now" : `${ago}s ago`}`}</span> : null}
        </div>
        <h2 className="mt-2 text-[24px] font-extrabold leading-tight md:text-[28px]">{headline(d)}</h2>
        {d.eta && live ? <p className="mt-1 text-[14px] text-white/90"><MapPin size={14} className="mr-1 inline" aria-hidden="true" />Estimated delivery <b>{day(d.eta)}</b></p> : null}
        {d.status === "delivered" ? <p className="mt-1 text-[14px] text-white/90">Delivered {d.events.filter((e) => e.status === "delivered").at(-1) ? fmt(d.events.filter((e) => e.status === "delivered").at(-1)!.at) : ""}</p> : null}
      </div>

      <div className="px-5 py-6 md:px-7">
        {closed ? (
          <div className="flex items-center gap-2 rounded-xl bg-srizoni-pink/10 p-4 text-sm font-bold capitalize text-dash-danger"><XCircle size={20} aria-hidden="true" /> Order {d.status}</div>
        ) : (
          <ol className="relative grid grid-cols-5" aria-label="Order progress">
            <span className="absolute left-[10%] right-[10%] top-5 h-1 rounded-full bg-dash-line" aria-hidden="true" />
            <span className="absolute left-[10%] top-5 h-1 rounded-full bg-srizoni-green transition-all duration-700" style={{ width: `${pct * 0.8}%` }} aria-hidden="true" />
            {STEPS.map(({ key, label }, i) => {
              const Icon = ICON[key];
              const done = i <= idx;
              const at = d.events.filter((e) => e.status === key).at(-1)?.at ?? (key === "pending" ? d.placedAt : undefined);
              return (
                <li key={key} className="relative text-center" aria-current={i === idx ? "step" : undefined}>
                  <span className={`relative mx-auto grid h-10 w-10 place-items-center rounded-full ring-4 ring-white ${done ? "bg-srizoni-green text-white" : "bg-dash-subtle text-dash-muted"} ${i === idx && live ? "motion-safe:animate-pulse" : ""}`}><Icon size={18} aria-hidden="true" /></span>
                  <span className={`mt-1.5 block text-[11px] leading-tight sm:text-[13px] ${done ? "font-bold text-dash-ink" : "text-dash-muted"}`}>{label}</span>
                  {at && done ? <span className="block text-[10px] leading-tight text-dash-muted sm:text-[11px]">{day(at)}</span> : null}
                </li>
              );
            })}
          </ol>
        )}

        {d.courier || d.trackingNumber ? (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-dash-subtle p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dash-surface text-dash-accent shadow-sm"><Truck size={20} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-dash-muted">Shipped with</p>
              <p className="truncate text-[15px] font-extrabold text-dash-ink">{d.courier ?? "Courier"}</p>
              {d.trackingNumber ? <p className="font-mono text-[13px] text-dash-ink">{d.trackingNumber}</p> : null}
            </div>
            {d.trackingNumber ? <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-xl border border-dash-accent px-4 py-2 text-[12px] font-bold text-dash-accent hover:bg-dash-surface">{copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? "Copied" : "Copy number"}</button> : null}
          </div>
        ) : null}

        {d.parcels && !closed ? (
          <div className="mt-6">
            <h3 className="mb-2 text-[15px] font-extrabold text-dash-ink">Your order comes in {d.parcels.length} parcels</h3>
            <ul className="space-y-2">
              {d.parcels.map((p, i) => (
                <li key={i} className="rounded-2xl bg-dash-subtle p-4 text-[13px]">
                  <p className="font-extrabold text-dash-ink">Parcel {i + 1} · {p.shop}</p>
                  <p className="text-dash-muted">{PARCEL_LABEL[p.status as ParcelStatus]}{p.hub && p.status !== "delivered" && p.status !== "dispatched" ? `: ${p.hub}` : ""}</p>
                  {p.courier ? <p className="mt-1 text-dash-ink">{p.courier} {p.trackingNumber ? <span className="font-mono">{p.trackingNumber}</span> : null}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <h3 className="mb-3 mt-7 text-[15px] font-extrabold text-dash-ink">Tracking updates</h3>
        {feed.length === 0 ? <p className="text-sm text-dash-muted">No updates yet.</p> : (
          <ol className="relative space-y-4 border-l-2 border-dash-line pl-5">
            {feed.map((e, i) => (
              <li key={`${e.at}-${i}`} className="relative">
                <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${i === 0 ? "bg-srizoni-green" : "bg-dash-line"}`} aria-hidden="true" />
                <p className={`text-[14px] ${i === 0 ? "font-extrabold text-dash-ink" : "font-semibold text-dash-ink"}`}>{e.note ?? ({ pending: "Order placed", confirmed: "Order confirmed by the shop", processing: "The seller is packing your order", shipped: "Handed to the courier", delivered: "Delivered to you", cancelled: "Order cancelled", returned: "Order returned" } as Record<string, string>)[e.status] ?? e.status}</p>
                <p className="text-[12px] text-dash-muted">{fmt(e.at)}</p>
              </li>
            ))}
          </ol>
        )}
        {d.status === "shipped" ? <p className="mt-5 text-[13px] text-dash-muted"><CircleHelp size={14} className="mr-1 inline" aria-hidden="true" />Parcel not arriving? <Link href="/account/support?topic=delivery" className="font-semibold">Get help with delivery</Link></p> : null}
      </div>
    </section>
  );
}
