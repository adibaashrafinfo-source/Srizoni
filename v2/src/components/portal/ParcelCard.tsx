import Link from "next/link";
import { MapPin, Printer, Store, Warehouse } from "lucide-react";
import ProductImage from "@/components/ui/ProductImage";
import ParcelActions, { type Role } from "@/components/portal/ParcelActions";
import { readyCouriers } from "@/lib/courier";
import { lineOptions } from "@/lib/variant-key";
import { Badge } from "@/components/dash/Table";
import { btn } from "@/components/dash/ui";
import { PARCEL_LABEL, blockedReason, parcelAmount } from "@/lib/delivery";
import { formatPrice } from "@/lib/utils";
import type { HubOption, ParcelRow } from "@/lib/shipments";

const TONE = { pending: "warning", to_hub: "info", at_hub: "accent", dispatched: "info", delivered: "success" } as const;
type Address = { fullName?: string; phone?: string; address?: string; district?: string; division?: string };
const when = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });

/** One parcel on the delivery pages of a seller or an admin. */
export default function ParcelCard({ p, role, hubs, myHub, stockAt = [] }: { p: ParcelRow; role: Role; hubs: HubOption[]; myHub?: number; stockAt?: number[] }) {
  const a = (p.order.shippingAddress ?? {}) as Address;
  const closed = p.order.status === "cancelled" || p.order.status === "returned";
  const blocked = blockedReason(p.order);
  const team = role !== "seller";
  // Hubs that hold everything in this parcel (and may send it, for Dhaka-only goods).
  const stockHubs = p.status === "pending" ? hubs.filter((h) => stockAt.includes(h.id)) : [];
  const ids = p.order.shipments.map((s) => s.id);
  const cod = p.order.paymentMethod === "cod";
  const amount = parcelAmount(p.order, p.items, ids[0] === p.id);
  const dhakaOnly = p.items.some((i) => i.product.dhakaOnly);
  const cashDue = cod && p.method === "seller" && !p.cashReceivedAt && !closed && (p.status === "dispatched" || p.status === "delivered");
  return (
    <li id={p.order.orderNumber} className="scroll-mt-24 overflow-hidden rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-dash-line px-4 py-3 md:px-5">
        <h2 className="font-mono text-[15px] font-extrabold text-dash-ink">{p.order.orderNumber}</h2>
        {closed ? <Badge tone="muted">{p.order.status === "cancelled" ? "Cancelled" : "Returned"}</Badge> : <Badge tone={TONE[p.status]}>{PARCEL_LABEL[p.status]}</Badge>}
        {p.method ? <Badge tone="muted">{p.method === "hub" ? "Through a hub" : "Seller's courier"}</Badge> : null}
        {dhakaOnly ? <Badge tone="danger">Dhaka only</Badge> : null}
        {ids.length > 1 ? <span className="text-[12px] text-dash-muted">Parcel {ids.indexOf(p.id) + 1} of {ids.length}</span> : null}
        <span className="text-[12px] text-dash-muted">{when(p.order.createdAt)}</span>
        <span className="ml-auto text-right text-[13px]">
          <b className="text-[15px]">{formatPrice(amount)}</b>
          <span className="block text-[12px] text-dash-muted">{cod ? "Collect on delivery" : `Paid online (${p.order.paymentStatus})`}</span>
        </span>
      </div>

      <div className="grid gap-4 px-4 py-4 md:grid-cols-[1.4fr_1fr_1fr] md:px-5">
        <ul className="min-w-0 space-y-2">
          {p.items.map((i, k) => (
            <li key={k} className="flex items-center gap-3">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{i.product.images[0] ? <ProductImage src={i.product.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
              <span className="min-w-0 text-[13px]"><span className="line-clamp-2 font-semibold">{i.product.title}</span><span className="text-[12px] text-dash-muted">Qty {i.quantity}{lineOptions(i) ? ` · ${lineOptions(i)}` : ""}</span></span>
            </li>
          ))}
        </ul>
        <div className="min-w-0 text-[13px]">
          <p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-dash-muted"><MapPin size={14} aria-hidden="true" />Deliver to</p>
          <p className="font-semibold">{a.fullName} · {a.phone}</p>
          <p className="text-dash-muted">{[a.address, a.district, a.division].filter(Boolean).join(", ")}</p>
        </div>
        <div className="min-w-0 text-[13px]">
          {team ? <><p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-dash-muted"><Store size={14} aria-hidden="true" />Seller</p><p className="mb-2 font-semibold">{p.seller.shopName}</p></> : null}
          {p.hub ? <><p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-dash-muted"><Warehouse size={14} aria-hidden="true" />Hub</p><p className="font-semibold">{p.hub.name}</p><p className="text-dash-muted">{p.hub.address}{p.hub.phone ? ` · ${p.hub.phone}` : ""}</p></> : null}
          {p.courier ? <p className="mt-2"><span className="text-dash-muted">{p.courier}</span> {p.trackingNumber ? <b className="font-mono">{p.trackingNumber}</b> : null}</p> : null}
          {team && p.courierStatus ? <p className="mt-1 text-dash-muted">Courier status: <b className="text-dash-ink">{p.courierStatus}</b></p> : null}
          {p.fromStock ? <p className="mt-1 font-semibold text-dash-accent">Packed from hub stock</p> : null}
          {!closed && stockHubs.length ? <p className="mt-1 font-semibold text-dash-success">In stock at {stockHubs.map((h) => h.label).join(", ")}{role === "seller" ? ": the hub can pack it." : ""}</p> : null}
          {cod && p.method === "seller" && p.cashReceivedAt ? <p className="mt-1 font-semibold text-dash-success">Cash received by Srizoni</p> : null}
          {cashDue && role === "seller" ? <p className="mt-1 font-semibold text-dash-warning">Payout waits until Srizoni has the cash.</p> : null}
        </div>
      </div>

      {closed ? null : (
        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-dash-line bg-dash-subtle/60 px-4 py-3 md:px-5">
          <div className="min-w-0 flex-1">
            {blocked ? <p className="text-[13px] font-semibold text-dash-warning">{blocked}</p> : (
              <ParcelActions key={`${p.status}-${p.hubId}-${p.bookingStartedAt ? 1 : 0}`} id={p.id} role={role} status={p.status} method={p.method} hubId={p.hubId} courier={p.courier} trackingNumber={p.trackingNumber} dhakaOnly={dhakaOnly} cashDue={cashDue} hubs={hubs}
                myHub={myHub} district={a.district} couriers={team ? readyCouriers() : []} booked={Boolean(p.courierRef)} bookingOpen={Boolean(p.bookingStartedAt)} stockHubs={team ? stockHubs : []} />
            )}
          </div>
          <Link href={`/slip/${p.id}`} target="_blank" className={btn("secondary", "sm")}><Printer size={15} aria-hidden="true" />Print slip</Link>
        </div>
      )}
    </li>
  );
}
