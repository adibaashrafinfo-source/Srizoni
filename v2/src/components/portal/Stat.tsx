import type { LucideIcon } from "lucide-react";

// A server component on purpose: pages hand it a Lucide icon, which cannot be passed into a client component.
export function Stat({ label, value, tone = "navy", icon: Icon }: { label: string; value: string | number; tone?: "navy" | "orange" | "green"; icon?: LucideIcon }) {
  const color = { navy: "text-srizoni-navy", orange: "text-srizoni-orange", green: "text-srizoni-green" }[tone];
  const chip = { navy: "bg-srizoni-navy/10 text-srizoni-navy", orange: "bg-srizoni-orange/10 text-srizoni-orange", green: "bg-srizoni-green/10 text-srizoni-green" }[tone];
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
      {Icon ? <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${chip}`}><Icon size={20} aria-hidden="true" /></span> : null}
      <div className="min-w-0">
        <div className="text-[12px] font-semibold text-srizoni-muted">{label}</div>
        <div className={`truncate text-[22px] font-extrabold leading-tight ${color}`}>{value}</div>
      </div>
    </div>
  );
}
