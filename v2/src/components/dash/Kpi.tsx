import type { LucideIcon } from "lucide-react";
import { card } from "@/components/dash/ui";

/** % change from `prev` to `cur`; null when there is nothing to compare with. */
export function change(cur: number, prev: number): number | null {
  if (!prev) return null;
  return ((cur - prev) / prev) * 100;
}

function Spark({ data, tone }: { data: number[]; tone: string }) {
  if (data.length < 2 || data.every((v) => v === 0)) return null;
  const max = Math.max(...data), min = Math.min(...data), span = max - min || 1;
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * 100).toFixed(1)},${(22 - ((v - min) / span) * 20).toFixed(1)}`).join(" ");
  return <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" className={`h-7 w-24 ${tone}`}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

/**
 * A headline number with its change against the previous period (arrow + words, not colour alone) and a sparkline.
 * `delta` null means there is no earlier figure; `isNew` shows "New" when the earlier period was zero.
 */
export default function Kpi({ label, value, delta, isNew, compare, spark = [], icon: Icon, invert = false }: { label: string; value: string; delta?: number | null; isNew?: boolean; compare: string; spark?: number[]; icon?: LucideIcon; invert?: boolean }) {
  const up = (delta ?? 0) >= 0;
  const good = invert ? !up : up;
  const tone = delta == null ? "text-dash-accent" : good ? "text-dash-success" : "text-dash-danger";
  return (
    <div className={`${card} flex min-w-0 flex-col p-4`}>
      <div className="flex items-center gap-2 text-[13px] font-medium text-dash-muted">{Icon ? <Icon size={15} aria-hidden="true" /> : null}{label}</div>
      <div className="mt-1 truncate text-[24px] font-extrabold leading-tight tracking-tight">{value}</div>
      <div className="mt-2 flex items-end justify-between gap-2">
        {delta != null ? (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold ${good ? "bg-dash-success-soft text-dash-success" : "bg-dash-danger-soft text-dash-danger"}`}>
            <span aria-hidden="true">{up ? "▲" : "▼"}</span>{Math.abs(delta) >= 1000 ? "999+" : Math.abs(delta).toFixed(Math.abs(delta) < 10 ? 1 : 0)}%
            <span className="sr-only">{up ? "up" : "down"} {compare}</span>
          </span>
        ) : <span className="text-[12px] text-dash-muted">{isNew ? "New this period" : "No earlier data"}</span>}
        <Spark data={spark} tone={tone} />
      </div>
      {delta != null ? <span className="mt-1 text-[11px] text-dash-muted" aria-hidden="true">{compare}</span> : null}
    </div>
  );
}
