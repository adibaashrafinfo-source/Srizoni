import Link from "next/link";
import { PackageOpen, Warehouse } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import PageHeader from "@/components/dash/PageHeader";
import ParcelCard from "@/components/portal/ParcelCard";
import { EmptyState, FilterTabs, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { btn, card } from "@/components/dash/ui";
import { PARCEL_VIEWS, parcelWhere, type ParcelView } from "@/lib/parcel-views";
import { ensureShipments, hubOptions, parcelInclude, stockFor } from "@/lib/shipments";

export const metadata = { title: "Delivery" };
const PER = 20;

export default async function AdminDelivery({ searchParams }: { searchParams: { view?: string; q?: string; hub?: string; page?: string } }) {
  await requireAdmin();
  await ensureShipments();
  const view: ParcelView = searchParams.view && searchParams.view in PARCEL_VIEWS ? (searchParams.view as ParcelView) : "pending";
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const hub = Math.max(0, Math.floor(Number(searchParams.hub)) || 0) || undefined;
  const page = pageOf(searchParams.page);
  const base = { ...(hub ? { hubId: hub } : {}), ...(q ? { OR: [{ order: { orderNumber: { contains: q } } }, { trackingNumber: { contains: q } }, { seller: { shopName: { contains: q } } }] } : {}) };
  const where = { AND: [base, parcelWhere(view)] };
  const keys = Object.keys(PARCEL_VIEWS) as ParcelView[];
  const [parcels, total, counts, hubs, cash] = await Promise.all([
    db.shipment.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: parcelInclude }),
    db.shipment.count({ where }),
    Promise.all(keys.map((v) => db.shipment.count({ where: { AND: [base, parcelWhere(v)] } }))),
    hubOptions(),
    db.shipment.count({ where: { method: "seller", cashReceivedAt: null, status: { in: ["dispatched", "delivered"] }, order: { paymentMethod: "cod", status: { notIn: ["cancelled", "returned"] } } } }),
  ]);
  const stock = await stockFor(parcels);
  const link = (o: { view?: ParcelView; page?: number; hub?: number | null }) => urlWith("/admin/delivery", { view: (o.view ?? view) === "pending" ? undefined : o.view ?? view, q, hub: o.hub === null ? undefined : o.hub ?? hub, page: o.page });
  const chip = (on: boolean) => `tap rounded-full px-3 py-1.5 text-[12px] font-semibold ring-1 ${on ? "bg-dash-accent text-dash-on-fill ring-transparent hover:text-dash-on-fill" : "bg-dash-surface text-dash-ink ring-dash-line hover:text-dash-accent"}`;
  return (
    <div className="space-y-4">
      <PageHeader title="Delivery" description="Every parcel of every order: who is sending it, where it is and which courier has it." actions={<Link href="/admin/hubs" className={btn("secondary")}><Warehouse size={16} aria-hidden="true" />Hubs</Link>} />
      {cash > 0 ? <p className="rounded-xl bg-dash-warning-soft px-4 py-3 text-[13px] font-semibold text-dash-warning">{cash} seller-sent cash-on-delivery parcel{cash === 1 ? " is" : "s are"} waiting for the cash. Their sales are not paid out until you press “Cash received” (look under With courier and Delivered).</p> : null}
      {hubs.length ? (
        <nav aria-label="Filter by hub" className="flex flex-wrap gap-2">
          <Link href={link({ hub: null })} aria-current={!hub ? "page" : undefined} className={chip(!hub)}>All parcels</Link>
          {hubs.map((h) => <Link key={h.id} href={link({ hub: h.id })} aria-current={hub === h.id ? "page" : undefined} className={chip(hub === h.id)}>{h.label}</Link>)}
        </nav>
      ) : <p className="rounded-xl bg-dash-info-soft px-4 py-3 text-[13px] font-semibold text-dash-info">No hub added yet. <Link href="/admin/hubs" className="underline">Add your first hub</Link> so sellers can drop parcels there.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <FilterTabs label="Filter parcels" items={keys.map((v, i) => ({ key: v, label: PARCEL_VIEWS[v], href: link({ view: v }), count: counts[i], active: v === view, alert: v === "to_hub" || v === "at_hub" }))} />
        <SearchBox action="/admin/delivery" value={q} label="Search parcels" placeholder="Order, tracking or shop" keep={{ view: view === "pending" ? undefined : view, hub: hub ? String(hub) : undefined }} />
      </div>
      {parcels.length === 0 ? (
        <div className={card}><EmptyState icon={PackageOpen} title={q ? "No parcel matches that search" : "No parcels here"} /></div>
      ) : <ul className="space-y-3">{parcels.map((p) => <ParcelCard key={p.id} p={p} stockAt={stock.get(p.id)} role="admin" hubs={hubs} />)}</ul>}
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PER))} total={total} unit={total === 1 ? "parcel" : "parcels"} href={(p) => link({ page: p })} />
    </div>
  );
}
