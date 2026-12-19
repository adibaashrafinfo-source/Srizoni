import { formatPrice } from "@/lib/utils";

/** CSS bar chart, one bar per day. `days` = [yyyy-mm-dd, value][]; keeps working with zero data. */
export function DailyBars({ days, label, money = true }: { days: [string, number][]; label: string; money?: boolean }) {
  const max = Math.max(1, ...days.map(([, v]) => v));
  const fmt = (v: number) => (money ? formatPrice(v) : String(v));
  return (
    <div>
      <div className="flex h-44 items-end gap-[3px]" role="img" aria-label={`${label}, highest ${fmt(max)}`}>
        {days.map(([d, v]) => (
          <div key={d} title={`${d}: ${fmt(v)}`} className="flex h-full flex-1 items-end">
            <div className={`w-full rounded-t ${v ? "bg-srizoni-orange" : "bg-srizoni-bg"}`} style={{ height: `${v ? Math.max(4, (v / max) * 100) : 2}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-srizoni-faint"><span>{days[0]?.[0]}</span><span>{days[days.length - 1]?.[0]}</span></div>
    </div>
  );
}

const TONE: Record<string, string> = { pending: "bg-srizoni-gold", confirmed: "bg-srizoni-blue", processing: "bg-srizoni-blue", shipped: "bg-srizoni-navy", delivered: "bg-srizoni-green", cancelled: "bg-[#c0262d]", returned: "bg-[#c0262d]" };

/** Horizontal bars for a status → count breakdown. */
export function StatusBars({ counts }: { counts: [string, number][] }) {
  const total = Math.max(1, counts.reduce((n, [, c]) => n + c, 0));
  return (
    <ul className="space-y-2 text-[13px]">
      {counts.map(([s, n]) => (
        <li key={s} className="flex items-center gap-3">
          <span className="w-24 capitalize">{s}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-srizoni-bg"><span className={`block h-full rounded-full ${TONE[s] ?? "bg-srizoni-navy"}`} style={{ width: `${(n / total) * 100}%` }} /></span>
          <b className="w-8 text-right">{n}</b>
        </li>
      ))}
    </ul>
  );
}
