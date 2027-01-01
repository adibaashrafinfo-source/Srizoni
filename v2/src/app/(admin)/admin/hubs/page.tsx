import Link from "next/link";
import { Boxes, Warehouse } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import PageHeader from "@/components/dash/PageHeader";
import HubForm from "@/components/portal/HubForm";
import HubStaff from "@/components/portal/HubStaff";
import { Badge, EmptyState } from "@/components/dash/Table";
import { btn, card } from "@/components/dash/ui";

export const metadata = { title: "Hubs" };

export default async function AdminHubs() {
  await requireAdmin();
  const hubs = await db.hub.findMany({ orderBy: { name: "asc" }, include: { staff: { where: { role: "hub_staff" }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true, phone: true } } } });
  const waiting = await Promise.all(hubs.map((h) => db.shipment.count({ where: { hubId: h.id, status: { in: ["to_hub", "at_hub"] } } })));
  const mains = hubs.filter((h) => !h.parentId).map((h) => ({ id: h.id, name: h.name }));
  // Each main hub followed by its sub-hubs.
  const ordered = hubs.filter((h) => !h.parentId).flatMap((m) => [m, ...hubs.filter((h) => h.parentId === m.id)]);
  return (
    <div className="space-y-4">
      <PageHeader back={{ href: "/admin/delivery", label: "Delivery" }} title="Hubs" description="Your warehouses. Sellers drop parcels at an open hub; a sub-hub sits under a main hub. Each hub's staff sign in to their own hub desk." actions={<Link href="/admin/hub-stock" className={btn("secondary")}><Boxes size={16} aria-hidden="true" />Hub stock</Link>} />
      <section className={`${card} p-5`} aria-labelledby="new-hub">
        <h2 id="new-hub" className="mb-3 text-[16px] font-bold">Add a hub</h2>
        <HubForm mains={mains} />
      </section>
      {ordered.length === 0 ? <div className={card}><EmptyState icon={Warehouse} title="No hub yet" text="Add the first one above." /></div> : (
        <ul className="space-y-3">
          {ordered.map((h) => {
            const n = waiting[hubs.findIndex((x) => x.id === h.id)];
            return (
              <li key={h.id} className={`${card} p-4 ${h.parentId ? "ml-5 md:ml-10" : ""}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-extrabold">{h.name}</h3>
                  <Badge tone={h.isActive ? "success" : "muted"}>{h.isActive ? "Open" : "Closed"}</Badge>
                  {h.parentId ? <Badge tone="muted">Sub-hub of {mains.find((m) => m.id === h.parentId)?.name}</Badge> : null}
                  <Link href={`/admin/delivery?view=at_hub&hub=${h.id}`} className="tap ml-auto text-[13px] font-semibold text-dash-accent">{n} parcel{n === 1 ? "" : "s"} here or coming</Link>
                </div>
                <p className="mt-1 text-[13px] text-dash-muted">{h.address}, {h.district}, {h.division}{h.phone ? ` · ${h.phone}` : ""}</p>
                <details className="mt-2">
                  <summary className="tap cursor-pointer text-[13px] font-semibold text-dash-accent">Staff sign-ins ({h.staff.length})</summary>
                  <div className="mt-3"><HubStaff hubId={h.id} staff={h.staff} /></div>
                </details>
                <details className="mt-2">
                  <summary className="tap cursor-pointer text-[13px] font-semibold text-dash-accent">Edit</summary>
                  <div className="mt-3"><HubForm mains={mains} hub={{ id: h.id, name: h.name, parentId: h.parentId, division: h.division, district: h.district, address: h.address, phone: h.phone, isActive: h.isActive }} /></div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
