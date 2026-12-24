import Link from "next/link";

export const PERIODS = [7, 30, 90] as const;
export type Days = (typeof PERIODS)[number];
export const readDays = (v?: string): Days => (PERIODS.includes(Number(v) as Days) ? (Number(v) as Days) : 30);

/** Segmented 7 / 30 / 90 day switch; plain links, so it works without script and the choice is in the address. */
export default function Period({ days, base }: { days: Days; base: string }) {
  return (
    <nav aria-label="Time period" className="inline-flex rounded-xl border border-dash-line bg-dash-surface p-1 shadow-dash-xs">
      {PERIODS.map((d) => (
        <Link key={d} href={d === 30 ? base : `${base}?days=${d}`} aria-current={d === days ? "page" : undefined} scroll={false}
          className={`grid h-9 min-w-[64px] place-items-center rounded-lg px-3 text-[13px] font-semibold ${d === days ? "bg-dash-accent text-dash-on-fill hover:text-dash-on-fill" : "text-dash-muted hover:bg-dash-subtle hover:text-dash-ink"}`}>
          {d} days
        </Link>
      ))}
    </nav>
  );
}
