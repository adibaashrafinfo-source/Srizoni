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
    <aside className="h-fit min-w-0 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 lg:sticky lg:top-20">
      <h2 className="mb-3 px-2 text-[12px] font-bold uppercase tracking-wide text-dash-muted">{t(title)}</h2>
      <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label={t(title)}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={active === href ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold ${active === href ? "bg-dash-accent text-dash-on-fill hover:text-dash-on-fill" : "text-dash-ink hover:bg-dash-subtle"}`}>{t(label)}</Link>
        ))}
      </nav>
    </aside>
  );
}
