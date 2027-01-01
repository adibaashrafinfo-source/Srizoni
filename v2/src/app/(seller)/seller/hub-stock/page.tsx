import { requireSeller } from "@/lib/guard";
import PageHeader from "@/components/dash/PageHeader";
import { StockHistory, StockList } from "@/components/hub/StockLists";
import { Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { STOCK_PER, stockView } from "@/lib/hub-stock-view";

export const metadata = { title: "Stock at hubs" };

export default async function SellerHubStock({ searchParams }: { searchParams: { q?: string; page?: string } }) {
  const { seller } = await requireSeller();
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);
  const { rows, total, moves } = await stockView({ sellerId: seller.id, q, page });
  return (
    <div className="space-y-4">
      <PageHeader title="Stock at hubs" description="Your goods kept at Srizoni hubs. Orders for them are packed by the hub, so you don't have to send anything." />
      <p className="rounded-xl bg-dash-info-soft px-4 py-3 text-[13px] font-semibold text-dash-info">To keep goods at a hub, take them there: the hub counts them in and they show up here.</p>
      <div className="flex"><SearchBox action="/seller/hub-stock" value={q} label="Search stock" placeholder="Product name" /></div>
      <StockList rows={rows} empty={q ? "Nothing matches that search." : "You have no goods at a hub yet."} />
      <Pager page={page} pages={Math.max(1, Math.ceil(total / STOCK_PER))} total={total} unit={total === 1 ? "line" : "lines"} href={(p) => urlWith("/seller/hub-stock", { q, page: p })} />
      <StockHistory moves={moves} />
    </div>
  );
}
