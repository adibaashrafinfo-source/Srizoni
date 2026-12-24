"use client";
import { useEffect, useRef, useState } from "react";

type Point = { label: string; value: number };
const taka = (v: number) => `৳${Math.round(v).toLocaleString("en-IN")}`;
const short = (v: number) => (v >= 1e5 ? `৳${(v / 1e5).toFixed(v >= 1e6 ? 0 : 1)}L` : v >= 1e3 ? `৳${Math.round(v / 1e3)}k` : `৳${Math.round(v)}`);

/**
 * Line + soft area of a daily series, drawn at its real width (no stretched strokes). The earlier period is a dashed
 * line underneath. Hover, tap or arrow keys show one day's value; a text summary is there for screen readers.
 */
export default function AreaChart({ points, previous, height = 220, summary }: { points: Point[]; previous?: number[]; height?: number; summary: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const padL = 44, padR = 8, padT = 12, padB = 26;
  const n = points.length;
  const max = Math.max(1, ...points.map((p) => p.value), ...(previous ?? []));
  const top = (() => { const step = 10 ** Math.floor(Math.log10(max)); return Math.ceil(max / step) * step; })();
  const iw = Math.max(1, w - padL - padR), ih = height - padT - padB;
  const x = (i: number) => padL + (n < 2 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => padT + ih - (v / top) * ih;
  const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const vals = points.map((p) => p.value);
  const ticks = [0, 0.5, 1].map((f) => f * top);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 90))));
  const pick = (clientX: number) => { const r = box.current!.getBoundingClientRect(); const i = Math.round(((clientX - r.left - padL) / iw) * (n - 1)); setAt(Math.min(n - 1, Math.max(0, i))); };
  return (
    <div ref={box} className="relative select-none" style={{ height }}>
      <p className="sr-only">{summary}</p>
      {w > 0 ? (
        <svg width={w} height={height} role="img" aria-label={summary} tabIndex={0}
          onMouseMove={(e) => pick(e.clientX)} onMouseLeave={() => setAt(null)} onTouchStart={(e) => pick(e.touches[0].clientX)} onTouchMove={(e) => pick(e.touches[0].clientX)}
          onFocus={() => setAt((v) => v ?? n - 1)} onBlur={() => setAt(null)}
          onKeyDown={(e) => { if (e.key === "ArrowLeft") { e.preventDefault(); setAt((v) => Math.max(0, (v ?? n - 1) - 1)); } if (e.key === "ArrowRight") { e.preventDefault(); setAt((v) => Math.min(n - 1, (v ?? 0) + 1)); } }}
          className="overflow-visible rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-dash-accent">
          <defs><linearGradient id="dash-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="[stop-color:rgb(var(--dash-accent))]" stopOpacity="0.22" /><stop offset="1" className="[stop-color:rgb(var(--dash-accent))]" stopOpacity="0" /></linearGradient></defs>
          {ticks.map((t) => <g key={t}><line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} className="stroke-dash-line" strokeDasharray={t ? "3 4" : undefined} /><text x={padL - 8} y={y(t) + 4} textAnchor="end" className="fill-dash-muted text-[11px]">{short(t)}</text></g>)}
          {points.map((p, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every / 2) ? <text key={p.label} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-dash-muted text-[11px]">{p.label}</text> : null)}
          {previous && previous.length === n ? <path d={line(previous)} fill="none" className="stroke-dash-muted/60" strokeWidth="1.5" strokeDasharray="4 4" /> : null}
          <path d={`${line(vals)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#dash-area)" />
          <path d={line(vals)} fill="none" className="stroke-dash-accent" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {at != null ? <g><line x1={x(at)} x2={x(at)} y1={padT} y2={padT + ih} className="stroke-dash-muted/50" /><circle cx={x(at)} cy={y(vals[at])} r="5" className="fill-dash-surface stroke-dash-accent" strokeWidth="2.5" /></g> : null}
        </svg>
      ) : null}
      {at != null && w > 0 ? (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-dash-ink px-2.5 py-1.5 text-[12px] text-dash-surface shadow-dash-lg" style={{ left: Math.min(w - 70, Math.max(70, x(at))) }} aria-live="polite">
          <b>{taka(vals[at])}</b> · {points[at].label}{previous && previous.length === n ? <span className="text-white/75"> · before {taka(previous[at])}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
