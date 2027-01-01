import Link from "next/link";
import { requireAdmin } from "@/lib/guard";
import PageHeader from "@/components/dash/PageHeader";
import ReceiveStockForm from "@/components/hub/ReceiveStockForm";
import { StockHistory, StockList } from "@/components/hub/StockLists";
import { Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import { STOCK_PER, stockView } from "@/lib/hub-stock-view";
import { hubOptions } from "@/lib/shipments";

export const metadata = { title: "Hub stock" };

export default async function AdminHubStock({ searchParams }: { searchParams: { hub?: string; q?: string; page?: string } }) {
  await requireAdmin();
  const hub = Math.max(0, Math.floor(Number(searchParams.hub)) || 0) || undefined;
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);
  const [{ rows, total, moves }, hubs] = await Promise.all([stockView({ hubId: hub, q, page }), hubOptions()]);
  const chip = (on: boolean) => `tap rounded-full px-3 py-1.5 text-[12px] font-semibold ring-1 ${on ? "bg-dash-accent text-dash-on-fill ring-transparent hover:text-dash-on-fill" : "bg-dash-surface text-dash-ink ring-dash-line hover:text-dash-accent"}`;
  return (
    <div className="space-y-4">
      <PageHeader back={{ href: "/admin/hubs", label: "Hubs" }} title="Hub stock" description="Goods sellers have left at your hubs. Orders can be packed straight from here." />
      {hubs.length ? (
        <>
          <nav aria-label="Filter by hub" className="flex flex-wrap gap-2">
            <Link href={urlWith("/admin/hub-stock", { q })} aria-current={!hub ? "page" : undefined} className={chip(!hub)}>All hubs</Link>
            {hubs.map((h) => <Link key={h.id} href={urlWith("/admin/hub-stock", { q, hub: h.id })} aria-current={hub === h.id ? "page" : undefined} className={chip(hub === h.id)}>{h.label}</Link>)}
          </nav>
          <section className={`${card} p-5`} aria-labelledby="take-in">
            <h2 id="take-in" className="mb-3 text-[16px] font-bold">Goods coming in</h2>
            <ReceiveStockForm api="/api/admin/stock" hubs={hubs} />
          </section>
        </>
      ) : <p className="rounded-xl bg-dash-info-soft px-4 py-3 text-[13px] font-semibold text-dash-info">No hub added yet. <Link href="/admin/hubs" className="underline">Add your first hub</Link> to keep stock.</p>}
      <div className="flex"><SearchBox action="/admin/hub-stock" value={q} label="Search stock" placeholder="Product name" keep={{ hub: hub ? String(hub) : undefined }} /></div>
      <StockList rows={rows} api="/api/admin/stock" hubs={hubs} empty={q ? "Nothing matches that search." : "Count in what a seller brings with the form above."} />
      <Pager page={page} pages={Math.max(1, Math.ceil(total / STOCK_PER))} total={total} unit={total === 1 ? "line" : "lines"} href={(p) => urlWith("/admin/hub-stock", { q, hub, page: p })} />
      <StockHistory moves={moves} />
    </div>
  );
}
