import { requireHub } from "@/lib/guard";
import PageHeader from "@/components/dash/PageHeader";
import ReceiveStockForm from "@/components/hub/ReceiveStockForm";
import { StockHistory, StockList } from "@/components/hub/StockLists";
import { Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import { STOCK_PER, stockView } from "@/lib/hub-stock-view";
import { hubOptions } from "@/lib/shipments";

export const metadata = { title: "Hub stock" };

export default async function HubStockPage({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const { hub } = await requireHub();
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);
  const [{ rows, total, moves }, hubs] = await Promise.all([stockView({ hubId: hub.id, q, page }), hubOptions()]);
  return (
    <div className="space-y-4">
      <PageHeader title="Stock" description={`Goods sellers keep at ${hub.name}. Every change is recorded with your name.`} />
      <section className={`${card} p-5`} aria-labelledby="take-in">
        <h2 id="take-in" className="mb-3 text-[16px] font-bold">Goods coming in</h2>
        <ReceiveStockForm api="/api/hub/stock" />
      </section>
      <div className="flex"><SearchBox action="/hub/stock" value={q} label="Search stock" placeholder="Product name" /></div>
      <StockList rows={rows} api="/api/hub/stock" hubs={hubs} empty={q ? "Nothing matches that search." : "Count in what a seller brings with the form above."} />
      <Pager page={page} pages={Math.max(1, Math.ceil(total / STOCK_PER))} total={total} unit={total === 1 ? "line" : "lines"} href={(p) => urlWith("/hub/stock", { q, page: p })} />
      <StockHistory moves={moves} />
    </div>
  );
}
