export default function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div>
      {label ? <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-srizoni-orange">{label}</div> : null}
      <div className="h-1.5 overflow-hidden rounded-full bg-[#e5e7eb]" role="progressbar" aria-label={label ?? "Progress"} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-srizoni-orange" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
