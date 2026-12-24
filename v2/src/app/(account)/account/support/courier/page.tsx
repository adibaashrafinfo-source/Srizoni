import Link from "next/link";
import { ArrowLeft, Truck } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import LocalDate from "@/components/layout/LocalDate";

export const metadata = { title: "Get help from the courier" };

export default async function CourierHelp() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id, status: { in: ["shipped", "delivered"] } }, orderBy: { updatedAt: "desc" }, take: 10, select: { orderNumber: true, status: true, courier: true, trackingNumber: true, estimatedDelivery: true, updatedAt: true } });
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div><Link href="/account/support" className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Help &amp; support</Link><h1 className="mt-1 text-[24px] font-extrabold text-dash-ink">Get help from the courier</h1><p className="text-[13px] text-dash-muted">The courier holds your parcel, so they can tell you exactly where it is. Have the tracking number ready when you call.</p></div>
      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-dash-ink">What to do</h2><ol className="list-decimal space-y-1 pl-5 text-[14px]"><li>Find your order below and note the courier and tracking number.</li><li>Call the courier or check their app with that number.</li><li>Ask them to confirm the status and when they will deliver.</li><li>No answer within 24 hours? <Link href="/account/support/contact?subject=Delivery%20problem" className="tap font-semibold">Contact us</Link> and we will follow up with the courier.</li></ol></section>
      {orders.length === 0 ? <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-8 text-center text-sm text-dash-muted">You have no shipped orders right now.</div> : (
        <ul className="space-y-3">{orders.map((o) => (
          <li key={o.orderNumber} className="flex flex-wrap items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dash-subtle text-dash-accent"><Truck size={20} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1"><Link href={`/account/orders/${o.orderNumber}`} className="font-bold">{o.orderNumber}</Link><p className="text-[13px] text-dash-muted capitalize">{o.status}{o.estimatedDelivery && o.status === "shipped" ? <> · expected <LocalDate value={o.estimatedDelivery} /></> : null}</p></div>
            <div className="text-right text-[13px]">{o.courier || o.trackingNumber ? <><b>{o.courier ?? "Courier"}</b><br /><span className="font-mono">{o.trackingNumber ?? "No number yet"}</span></> : <span className="text-dash-muted">The courier has not been added yet</span>}</div>
          </li>))}
        </ul>
      )}
    </div>
  );
}
