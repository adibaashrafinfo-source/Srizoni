"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, CircleHelp, ClipboardList, FileText, PackageSearch, RotateCcw, Search, ShieldCheck, Truck, Wallet, type LucideIcon } from "lucide-react";
import { HELP_ARTICLES, HELP_TOPICS, type HelpTopic } from "@/lib/help";

const ICON: Record<HelpTopic, LucideIcon> = { recommended: CircleHelp, orders: FileText, delivery: Truck, returns: RotateCcw, payments: Wallet, safety: ShieldCheck };

/** Help centre: a big search box, topic tabs and a list of articles. Searching looks through the whole text, not just titles. */
export default function HelpCenter({ initialTopic }: { initialTopic: HelpTopic }) {
  const [topic, setTopic] = useState<HelpTopic>(initialTopic);
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return HELP_ARTICLES.filter((a) => a.topics.includes(topic));
    return HELP_ARTICLES.filter((a) => [a.title, ...a.body, ...(a.steps ?? [])].join(" ").toLowerCase().includes(term));
  }, [q, topic]);
  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex items-center overflow-hidden rounded-full border-[3px] border-srizoni-ink bg-white">
        <Search size={18} className="ml-4 shrink-0 text-dash-muted" aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search help articles" placeholder="Have any questions? Ask them here!" className="min-w-0 flex-1 bg-transparent px-3 py-3.5 text-[15px] outline-none placeholder:text-srizoni-faint" />
        <button aria-label="Search" className="m-1 grid h-11 w-14 place-items-center rounded-full bg-srizoni-orange text-white hover:bg-srizoni-orange-dark"><Search size={22} aria-hidden="true" /></button>
      </form>

      <h2 className="mb-1 mt-6 text-[22px] font-extrabold text-srizoni-ink">Help articles</h2>
      <div role="tablist" aria-label="Help topics" className="no-scrollbar -mx-4 flex gap-6 overflow-x-auto border-b border-dash-line shadow-dash-xs px-4 sm:mx-0 sm:px-0">
        {HELP_TOPICS.map((t) => {
          const Icon = ICON[t.key];
          const on = !q.trim() && topic === t.key;
          return (
            <button key={t.key} role="tab" aria-selected={on} onClick={() => { setTopic(t.key); setQ(""); }} className={`flex shrink-0 flex-col items-center pt-3 text-[15px] ${on ? "font-extrabold text-srizoni-ink" : "font-semibold text-dash-muted hover:text-srizoni-ink"}`}>
              <span className="flex items-center gap-2"><Icon size={17} aria-hidden="true" />{t.label}</span>
              <span className={`mt-2.5 h-1 w-9 rounded-full ${on ? "bg-srizoni-ink" : "bg-transparent"}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {q.trim() ? <p className="mt-3 text-[13px] text-dash-muted" role="status">{results.length} {results.length === 1 ? "article" : "articles"} for &ldquo;{q.trim()}&rdquo;</p> : null}
      {results.length === 0 ? (
        <div className="py-10 text-center"><p className="font-bold text-srizoni-ink">No articles found</p><p className="mt-1 text-sm text-dash-muted">Try different words, or <Link href="/account/support/contact" className="font-semibold">contact us</Link>.</p></div>
      ) : (
        <ul className="divide-y divide-[#eee]">
          {results.map((a) => (
            <li key={a.slug}><Link href={`/account/support/${a.slug}`} className="flex items-center justify-between gap-3 py-4 text-[16px] leading-snug text-srizoni-ink hover:text-srizoni-navy"><span>{a.title}</span><ChevronRight size={18} className="shrink-0 text-srizoni-faint" aria-hidden="true" /></Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SupportShortcuts({ unread }: { unread: number }) {
  const row = "flex items-center justify-between gap-3 px-1 py-4 text-[16px] font-semibold text-srizoni-ink hover:text-srizoni-navy";
  return (
    <>
      <ul className="mt-2 divide-y divide-[#eee] border-y-8 border-srizoni-bg">
        <li><Link href="/account/support/records" className={row}><span className="flex items-center gap-3"><ClipboardList size={20} aria-hidden="true" /> Customer support records</span><ChevronRight size={18} className="text-srizoni-faint" aria-hidden="true" /></Link></li>
        <li><Link href="/account/support/request" className={row}><span className="flex items-center gap-3"><PackageSearch size={20} aria-hidden="true" /> Request an item</span><ChevronRight size={18} className="text-srizoni-faint" aria-hidden="true" /></Link></li>
      </ul>
      <section className="py-6 text-center" aria-label="Delivery help">
        <h2 className="text-[18px] font-extrabold text-srizoni-ink">Having delivery issues?</h2>
        <Link href="/account/support/courier" className="mx-auto mt-4 block max-w-md rounded-full border border-srizoni-ink py-3.5 text-[16px] font-semibold text-srizoni-ink hover:bg-srizoni-bg hover:text-srizoni-ink">Get help from the courier</Link>
        <p className="mt-5 text-[15px] font-semibold text-srizoni-ink">Still can&apos;t solve the problem? <Link href="/account/support/contact" className="ml-1 inline-flex items-center gap-1.5 font-bold text-srizoni-orange">Contact us{unread > 0 ? <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-srizoni-orange px-1 text-[11px] font-extrabold text-white" aria-label={`${unread} open`}>{unread}</span> : null}<ChevronRight size={16} aria-hidden="true" /></Link></p>
      </section>
    </>
  );
}
