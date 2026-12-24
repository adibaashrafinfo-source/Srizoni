const COLOR: Record<string, string> = { pending: "#d97706", confirmed: "#0284c7", processing: "#4f46e5", shipped: "#1d4ed8", delivered: "#14733a", cancelled: "#6b7280", returned: "#db2777" };
const ORDER = ["pending", "confirmed", "processing", "shipped", "delivered", "returned", "cancelled"];

/** Ring chart of order statuses with a legend that carries the numbers (the ring is decoration for the legend). */
export default function Donut({ counts }: { counts: Record<string, number> }) {
  const rows = ORDER.filter((s) => counts[s]).map((s) => ({ s, n: counts[s] }));
  const total = rows.reduce((t, r) => t + r.n, 0);
  if (!total) return <p className="py-8 text-center text-[13px] text-dash-muted">No orders in this period.</p>;
  let at = 25;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 42 42" className="h-full w-full -rotate-0" aria-hidden="true">
          <circle cx="21" cy="21" r="15.9" fill="none" className="stroke-dash-subtle" strokeWidth="6" />
          {rows.map(({ s, n }) => { const len = (n / total) * 100; const el = <circle key={s} cx="21" cy="21" r="15.9" fill="none" stroke={COLOR[s]} strokeWidth="6" strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={at} />; at -= len; return el; })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center"><div><div className="text-[20px] font-extrabold leading-none">{total}</div><div className="text-[11px] text-dash-muted">orders</div></div></div>
      </div>
      <ul className="min-w-[150px] flex-1 space-y-1.5 text-[13px]">
        {rows.map(({ s, n }) => (
          <li key={s} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: COLOR[s] }} aria-hidden="true" /><span className="flex-1 capitalize">{s}</span><b>{n}</b><span className="w-10 text-right text-dash-muted">{Math.round((n / total) * 100)}%</span></li>
        ))}
      </ul>
    </div>
  );
}
