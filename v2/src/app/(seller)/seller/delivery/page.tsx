import { PackageOpen } from "lucide-react";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import PageHeader from "@/components/dash/PageHeader";
import ParcelCard from "@/components/portal/ParcelCard";
import { EmptyState, FilterTabs, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import { PARCEL_VIEWS, parcelWhere, type ParcelView } from "@/lib/parcel-views";
import { ensureShipments, hubOptions, parcelInclude, stockFor } from "@/lib/shipments";

export const metadata = { title: "Delivery" };
const PER = 20;

export default async function SellerDelivery({ searchParams }: { searchParams: { view?: string; q?: string; page?: string } }) {
  const { seller } = await requireSeller();
  await ensureShipments();
  const view: ParcelView = searchParams.view && searchParams.view in PARCEL_VIEWS ? (searchParams.view as ParcelView) : "pending";
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);
  const mine = { sellerId: seller.id, ...(q ? { order: { orderNumber: { contains: q } } } : {}) };
  const where = { AND: [mine, parcelWhere(view)] };
  const keys = Object.keys(PARCEL_VIEWS) as ParcelView[];
  const [parcels, total, counts, hubs] = await Promise.all([
    db.shipment.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: parcelInclude }),
    db.shipment.count({ where }),
    Promise.all(keys.map((v) => db.shipment.count({ where: { AND: [mine, parcelWhere(v)] } }))),
    hubOptions(),
  ]);
  const stock = await stockFor(parcels);
  const link = (o: { view?: ParcelView; page?: number }) => urlWith("/seller/delivery", { view: (o.view ?? view) === "pending" ? undefined : o.view ?? view, q, page: o.page });
  return (
    <div className="space-y-4">
      <PageHeader title="Delivery" description="Send each parcel your way: drop it at a Srizoni hub, or send it with your own courier and add the tracking number." />
      <div className="flex flex-wrap items-center gap-2">
        <FilterTabs label="Filter parcels" items={keys.map((v, i) => ({ key: v, label: PARCEL_VIEWS[v], href: link({ view: v }), count: counts[i], active: v === view, alert: v === "pending" }))} />
        <SearchBox action="/seller/delivery" value={q} label="Search parcels" placeholder="Order number" keep={{ view: view === "pending" ? undefined : view }} />
      </div>
      {parcels.length === 0 ? (
        <div className={card}><EmptyState icon={PackageOpen} title={q ? "No parcel matches that search" : view === "pending" ? "Nothing to send right now" : "No parcels here"} text={view === "pending" ? "A new order shows up here as soon as a shopper buys from you." : undefined} /></div>
      ) : <ul className="space-y-3">{parcels.map((p) => <ParcelCard key={p.id} p={p} stockAt={stock.get(p.id)} role="seller" hubs={hubs} />)}</ul>}
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PER))} total={total} unit={total === 1 ? "parcel" : "parcels"} href={(p) => link({ page: p })} />
    </div>
  );
}
