import { PackageOpen } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireHub } from "@/lib/guard";
import { db } from "@/lib/db";
import PageHeader from "@/components/dash/PageHeader";
import ParcelCard from "@/components/portal/ParcelCard";
import { EmptyState, FilterTabs, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import { ensureShipments, hubOptions, parcelInclude, stockFor } from "@/lib/shipments";

export const metadata = { title: "Hub parcels" };
const PER = 20;
const VIEWS = { incoming: "Arriving", here: "At this hub", pack: "To send / pack", dispatched: "With courier", delivered: "Delivered", hold: "Cancelled, still here" } as const;
type View = keyof typeof VIEWS;
const open: Prisma.OrderWhereInput = { status: { notIn: ["cancelled", "returned"] } };

export default async function HubParcels({ searchParams }: { searchParams: { view?: string; q?: string; page?: string } }) {
  const { hub } = await requireHub();
  await ensureShipments();
  const view: View = searchParams.view && searchParams.view in VIEWS ? (searchParams.view as View) : "here";
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);

  // Waiting parcels have no hub yet. Staff see those their stock covers, plus the ones they look up by order number
  // (a seller at the counter), so a hub never browses every customer's address.
  const stocked = (await db.hubStock.findMany({ where: { hubId: hub.id, quantity: { gt: 0 } }, select: { productId: true } })).map((s) => s.productId);
  const waiting = stocked.length ? await db.shipment.findMany({ where: { status: "pending", order: open, items: { some: { productId: { in: stocked } } } }, orderBy: { id: "asc" }, take: 200, include: parcelInclude }) : [];
  const cover = await stockFor(waiting);
  const packable = waiting.filter((p) => cover.get(p.id)?.includes(hub.id)).map((p) => p.id);
  const looked: Prisma.ShipmentWhereInput | null = q && q.length >= 8 ? { status: "pending", order: { ...open, orderNumber: q.toUpperCase() } } : null;

  const search: Prisma.ShipmentWhereInput = q ? { OR: [{ order: { orderNumber: { contains: q } } }, { trackingNumber: { contains: q } }] } : {};
  const where = (v: View): Prisma.ShipmentWhereInput => ({
    AND: [search, v === "pack" ? { OR: [{ id: { in: packable }, order: open }, ...(looked ? [looked] : [])] }
      : v === "hold" ? { hubId: hub.id, status: { in: ["to_hub", "at_hub"] }, order: { status: { in: ["cancelled", "returned"] } } }
      : { hubId: hub.id, status: v === "incoming" ? "to_hub" : v === "here" ? "at_hub" : v, order: open }],
  });
  const keys = Object.keys(VIEWS) as View[];
  const [parcels, total, counts, hubs] = await Promise.all([
    db.shipment.findMany({ where: where(view), orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: parcelInclude }),
    db.shipment.count({ where: where(view) }),
    Promise.all(keys.map((v) => db.shipment.count({ where: where(v) }))),
    hubOptions(),
  ]);
  const link = (o: { view?: View; page?: number }) => urlWith("/hub", { view: (o.view ?? view) === "here" ? undefined : o.view ?? view, q, page: o.page });
  return (
    <div className="space-y-4">
      <PageHeader title="Parcels" description={`${hub.name}: count parcels in, pack from stock and hand them to a courier.`} />
      <div className="flex flex-wrap items-center gap-2">
        <FilterTabs label="Filter parcels" items={keys.map((v, i) => ({ key: v, label: VIEWS[v], href: link({ view: v }), count: counts[i], active: v === view, alert: v === "incoming" || v === "here" }))} />
        <SearchBox action="/hub" value={q} label="Search parcels" placeholder="Order or tracking number" keep={{ view: view === "here" ? undefined : view }} />
      </div>
      {view === "pack" ? <p className="text-[13px] text-dash-muted">Orders your stock can fill are listed here. A seller at the counter with a parcel you don&apos;t see? Search the full order number.</p> : null}
      {view === "hold" && total > 0 ? <p className="rounded-xl bg-dash-warning-soft px-4 py-3 text-[13px] font-semibold text-dash-warning">These orders were cancelled. Keep the parcels aside for the seller.</p> : null}
      {parcels.length === 0 ? (
        <div className={card}><EmptyState icon={PackageOpen} title={q ? "No parcel matches that search" : "No parcels here"} /></div>
      ) : <ul className="space-y-3">{parcels.map((p) => <ParcelCard key={p.id} p={p} role="hub" hubs={hubs} myHub={hub.id} stockAt={cover.get(p.id)?.filter((h) => h === hub.id)} />)}</ul>}
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PER))} total={total} unit={total === 1 ? "parcel" : "parcels"} href={(p) => link({ page: p })} />
    </div>
  );
}
