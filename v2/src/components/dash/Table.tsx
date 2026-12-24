import Link from "next/link";
import { Inbox, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { card } from "@/components/dash/ui";

export type Col = { label: string; align?: "right" | "center"; /** shown as the card's title on phones, without a label */ main?: boolean; className?: string };
export type Row = { key: string | number; cells: React.ReactNode[]; className?: string };

/**
 * The one dashboard table. Wide screens get a normal table; under 768px each row turns into a card whose cells are
 * labelled with their column name (CSS in globals.css, `.dash-table`). Server component: actions inside cells can be
 * client components.
 */
export function DataTable({ cols, rows, empty, minWidth = 720, caption }: { cols: Col[]; rows: Row[]; empty?: React.ReactNode; minWidth?: number; caption?: string }) {
  const align = (c: Col) => (c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left");
  return (
    <div className="md:overflow-x-auto">
      <table className="dash-table w-full text-[13px]" style={{ "--min": `${minWidth}px` } as React.CSSProperties}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="border-b border-dash-line bg-dash-subtle/70 text-[12px] text-dash-muted">
          <tr>{cols.map((c) => <th key={c.label} scope="col" className={`whitespace-nowrap px-4 py-3 font-semibold ${align(c)} ${c.className ?? ""}`}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? <tr className="dash-empty"><td colSpan={cols.length} className="px-4 py-2">{empty ?? <EmptyState title="Nothing here yet" />}</td></tr> : null}
          {rows.map((r) => (
            <tr key={r.key} className={`border-t border-dash-line align-middle transition-colors first:border-t-0 hover:bg-dash-subtle/50 ${r.className ?? ""}`}>
              {r.cells.map((cell, i) => <td key={i} data-label={cols[i]?.main ? "" : cols[i]?.label} className={`px-4 py-3 ${cols[i] ? align(cols[i]) : ""} ${cols[i]?.main ? "dash-main" : ""} ${cols[i]?.className ?? ""}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Card around a list: optional toolbar (search, filters) on top, the table or list inside, pager below. */
export function ListCard({ toolbar, children, footer }: { toolbar?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className={`${card} overflow-hidden`}>
      {toolbar ? <div className="flex flex-wrap items-center gap-2 border-b border-dash-line px-4 py-3">{toolbar}</div> : null}
      {children}
      {footer ? <div className="border-t border-dash-line px-4 py-3">{footer}</div> : null}
    </section>
  );
}

/** Filter links with counts (status, role ...). The current one carries aria-current. */
export function FilterTabs({ label, items }: { label: string; items: { key: string; label: string; href: string; count?: number; active: boolean; alert?: boolean }[] }) {
  return (
    <nav aria-label={label} className="no-scrollbar relative -mx-1 flex gap-1.5 overflow-x-auto px-1">
      {items.map((t) => (
        <Link key={t.key} href={t.href} aria-current={t.active ? "page" : undefined} className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition-colors max-sm:h-11 ${t.active ? "bg-dash-accent text-dash-on-fill hover:text-dash-on-fill" : "text-dash-ink hover:bg-dash-subtle hover:text-dash-ink"}`}>
          {t.label}
          {t.count !== undefined ? <span className={`rounded-full px-1.5 text-[11px] font-bold ${t.active ? "bg-dash-surface text-dash-accent" : t.alert && t.count > 0 ? "bg-dash-cta text-dash-on-fill" : "bg-dash-subtle text-dash-muted"}`}>{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/** GET search form that keeps the other filters (hidden fields). */
export function SearchBox({ action, value, placeholder, label, keep = {} }: { action: string; value?: string; placeholder: string; label: string; keep?: Record<string, string | undefined> }) {
  return (
    <form action={action} role="search" className="relative ml-auto w-full sm:w-72">
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dash-muted" />
      <input name="q" defaultValue={value} aria-label={label} placeholder={placeholder} className="h-11 w-full rounded-xl border border-dash-line bg-dash-canvas pl-9 pr-3 text-[14px] outline-none placeholder:text-dash-muted focus:border-dash-accent focus:bg-dash-surface sm:h-10" />
    </form>
  );
}

export function Pager({ page, pages, total, href, unit = "items" }: { page: number; pages: number; total: number; href: (p: number) => string; unit?: string }) {
  if (pages <= 1) return <p className="text-[12px] text-dash-muted">{total.toLocaleString("en-IN")} {unit}</p>;
  const btn = "inline-flex h-9 items-center rounded-xl border border-dash-line px-3 text-[13px] font-semibold text-dash-ink hover:bg-dash-subtle hover:text-dash-ink max-sm:h-11";
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
      <p className="text-dash-muted">Page {page} of {pages} · {total.toLocaleString("en-IN")} {unit}</p>
      <div className="flex gap-2">{page > 1 ? <Link href={href(page - 1)} className={btn}>← Previous</Link> : null}{page < pages ? <Link href={href(page + 1)} className={btn}>Next →</Link> : null}</div>
    </nav>
  );
}

export function EmptyState({ title, text, icon: Icon = Inbox, action }: { title: string; text?: React.ReactNode; icon?: LucideIcon; action?: React.ReactNode }) {
  return (
    <div className="px-6 py-12 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-dash-subtle text-dash-muted"><Icon size={22} aria-hidden="true" /></span>
      <p className="mt-3 text-[15px] font-semibold text-dash-ink">{title}</p>
      {text ? <p className="mx-auto mt-1 max-w-sm text-[13px] text-dash-muted">{text}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Small coloured label for states other than order status (active/hidden, paid, live ...). */
export function Badge({ tone = "muted", children }: { tone?: "success" | "warning" | "danger" | "info" | "muted" | "accent"; children: React.ReactNode }) {
  const t = { success: "bg-dash-success-soft text-dash-success", warning: "bg-dash-warning-soft text-dash-warning", danger: "bg-dash-danger-soft text-dash-danger", info: "bg-dash-info-soft text-dash-info", muted: "bg-dash-subtle text-dash-muted", accent: "bg-dash-accent-soft text-dash-accent" }[tone];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${t}`}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{children}</span>;
}

/** Page number from ?page=, clamped. */
export const pageOf = (raw?: string) => Math.min(500, Math.max(1, Math.floor(Number(raw)) || 1));
/** Build a URL keeping the given params; empty ones dropped. */
export function urlWith(base: string, params: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "" && !(k === "page" && Number(v) <= 1)) p.set(k, String(v));
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}
