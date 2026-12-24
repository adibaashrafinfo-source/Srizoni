import type { LucideIcon } from "lucide-react";

// A server component on purpose: pages hand it a Lucide icon, which cannot be passed into a client component.
// The tone colours only the icon chip; the number stays in the main text colour so cards read evenly.
export function Stat({ label, value, tone = "navy", icon: Icon }: { label: string; value: string | number; tone?: "navy" | "orange" | "green"; icon?: LucideIcon }) {
  const chip = { navy: "bg-dash-accent-soft text-dash-accent", orange: "bg-dash-warning-soft text-dash-warning", green: "bg-dash-success-soft text-dash-success" }[tone];
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dash-line bg-dash-surface p-4 shadow-dash-xs">
      {Icon ? <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${chip}`}><Icon size={20} aria-hidden="true" /></span> : null}
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-dash-muted">{label}</div>
        <div className="truncate text-[22px] font-extrabold leading-tight tracking-tight text-dash-ink">{value}</div>
      </div>
    </div>
  );
}
