"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { INFO_GROUPS } from "@/lib/info-links";

/** Side menu of the information pages; the current one is marked. */
export default function InfoNav() {
  const path = usePathname();
  return (
    <nav aria-label="Information pages" className="space-y-5 rounded-2xl bg-white p-5">
      {INFO_GROUPS.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[13px] font-bold text-srizoni-ink">{g.title}</p>
          <ul>
            {g.links.map((l) => {
              const on = path === l.href;
              return <li key={l.href}><Link href={l.href} aria-current={on ? "page" : undefined} className={`flex min-h-10 items-center rounded-lg px-3 text-[14px] ${on ? "bg-srizoni-navy/10 font-bold text-srizoni-navy" : "text-srizoni-muted hover:bg-srizoni-bg"}`}>{l.label}</Link></li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
