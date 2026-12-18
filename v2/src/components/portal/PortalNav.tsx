"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/layout/useT";

export default function PortalNav({ title, links }: { title: string; links: [string, string][]; active?: string }) {
  const t = useT();
  const path = usePathname();
  // The most specific link that matches the current path wins (so /seller/products/new does not also light up /seller/products).
  const active = links.map(([h]) => h).filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0] ?? "";
  return (
    <aside className="h-fit min-w-0 rounded-2xl bg-white p-4 lg:sticky lg:top-20">
      <h2 className="mb-3 px-2 text-[12px] font-bold uppercase tracking-wide text-srizoni-faint">{t(title)}</h2>
      <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label={t(title)}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={active === href ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold ${active === href ? "bg-srizoni-navy text-white hover:text-white" : "text-srizoni-ink hover:bg-srizoni-bg"}`}>{t(label)}</Link>
        ))}
      </nav>
    </aside>
  );
}

export function Stat({ label, value, tone = "navy" }: { label: string; value: string | number; tone?: "navy" | "orange" | "green" }) {
  const t = useT();
  const color = { navy: "text-srizoni-navy", orange: "text-srizoni-orange", green: "text-srizoni-green" }[tone];
  return (
    <div className="rounded-xl border border-[#eee] bg-white p-4">
      <div className="text-[12px] font-semibold text-srizoni-muted">{t(label)}</div>
      <div className={`mt-1 text-2xl font-extrabold ${color}`}>{value}</div>
    </div>
  );
}
