import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import PageHeader from "@/components/dash/PageHeader";
import StatusPill from "@/components/portal/StatusPill";
import { btn } from "@/components/dash/ui";

import { notFound } from "next/navigation";
import { Undo2 } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import LiveTracking from "@/components/portal/LiveTracking";
import PaymentForm from "@/components/portal/PaymentForm";
import CancelOrderButton from "@/components/portal/CancelOrderButton";
import { STATUS_INFO, RETURN_WINDOW_DAYS, returnDeadline, returnableQty, type ReturnStatusKey } from "@/lib/returns";
import { toTracking, trackingParcels } from "@/lib/tracking";

export const metadata = { title: "Track order" };

type Address = { fullName?: string; phone?: string; address?: string; district?: string; division?: string };

export default async function OrderTrackPage({ params }: { params: { orderNumber: string } }) {
  const user = await requireUser();
  const o = await db.order.findFirst({
    where: { orderNumber: params.orderNumber, userId: user.id },
    include: {
      events: { orderBy: { createdAt: "asc" } },
      shipments: trackingParcels,
      items: { include: { product: { select: { title: true, slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } }, returns: { select: { rma: true, status: true, quantity: true } } } },
    },
  });
  if (!o) notFound();
  const a = (o.shippingAddress ?? {}) as Address;
  const addr = [a.address, a.district, a.division].filter(Boolean).join(", ");
  const row = "flex justify-between text-[14px]";
  const canCancel = o.status === "pending" || o.status === "confirmed";
  const deadline = returnDeadline(o);
  const returnOpen = o.status === "delivered" && deadline.getTime() >= Date.now();
  const help = `/contact?subject=${encodeURIComponent(`Question about order ${o.orderNumber}`)}`;
  return (
    <div>
      <PageHeader back={{ href: "/account/orders", label: "Your orders" }} title={<span className="flex flex-wrap items-center gap-3">Order {o.orderNumber}<StatusPill status={o.status} /></span>} description={<>Placed <LocalDate value={o.createdAt} style="datetime" /> · {o.paymentMethod.toUpperCase()} · payment {o.paymentStatus}</>} actions={<Link href={help} className={btn("secondary", "sm")}>Need help?</Link>} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
      <LiveTracking orderNumber={o.orderNumber} initial={toTracking(o)} />

      {canCancel ? <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><p className="mb-2 text-[13px] text-dash-muted">Changed your mind? You can cancel until we start packing your order.</p><CancelOrderButton id={o.id} /></section> : null}
      {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /></section> : null}

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-1 font-extrabold text-dash-ink">Items</h2>
        {o.status === "delivered" ? <p className="mb-3 text-[12px] text-dash-muted">{returnOpen ? <>Return window open until <b><LocalDate value={deadline} /></b> ({RETURN_WINDOW_DAYS} days after delivery). Your request goes to the seller; Srizoni steps in if you disagree.</> : "The return window for this order has ended."}</p> : null}
        <ul className="divide-y divide-dash-line">
          {o.items.map((i) => {
            const left = returnableQty(i.quantity, i.returns);
            return (
              <li key={i.id} className="flex gap-3 py-3">
                <Link href={`/product/${i.product.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{i.product.images[0] ? <ProductImage src={i.product.images[0].imageUrl} alt="" sizes="64px" className="object-cover" /> : null}</Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${i.product.slug}`} className="line-clamp-2 text-[14px] font-semibold text-dash-ink">{i.product.title}</Link>
                  <p className="text-[12px] text-dash-muted">Qty {i.quantity} · {formatPrice(Number(i.totalPrice))}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {i.returns.map((r) => <Link key={r.rma} href={`/account/returns/${r.rma}`} className={`rounded-full px-3 py-1 text-[11px] font-bold ${STATUS_INFO[r.status as ReturnStatusKey].tone}`}>Return {r.rma}: {STATUS_INFO[r.status as ReturnStatusKey].label}</Link>)}
                    {returnOpen && left > 0 ? <Link href={`/account/returns/new?item=${i.id}`} className="inline-flex items-center gap-1 rounded-xl border border-dash-accent px-3 py-1 text-[12px] font-bold text-dash-accent hover:bg-dash-subtle"><Undo2 size={13} aria-hidden="true" /> Return item</Link> : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-dash-ink">Delivery address</h2><p className="text-[14px] font-semibold">{a.fullName}</p><p className="text-[13px] text-dash-muted">{a.phone}</p><p className="mt-1 text-[13px]">{addr || "—"}</p></section>
        <section className="space-y-2 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-dash-ink">Payment summary</h2>
          <div className={row}><span className="text-dash-muted">Subtotal</span><span>{formatPrice(Number(o.subtotal))}</span></div>
          <div className={row}><span className="text-dash-muted">Shipping</span><span>{Number(o.shippingFee) === 0 ? "Free" : formatPrice(Number(o.shippingFee))}</span></div>
          {Number(o.discountAmount) > 0 ? <div className={row}><span className="text-dash-muted">Discount</span><span className="text-dash-success">-{formatPrice(Number(o.discountAmount))}</span></div> : null}
          <div className={`${row} border-t border-dash-line pt-2 font-bold`}><span>Total</span><span className="text-dash-ink">{formatPrice(Number(o.totalAmount))}</span></div>
          {o.paymentReference ? <p className="text-[12px] text-dash-muted">TrxID {o.paymentReference} from {o.paymentSender ?? ""}</p> : null}
        </section>
      
              <p className="rounded-2xl border border-dash-line bg-dash-surface p-4 text-[13px] text-dash-muted shadow-dash-xs">Need help with this order? <Link href="/account/support" className="tap font-semibold">Help &amp; support</Link> · <Link href={help} className="tap font-semibold">Contact us</Link></p>
      </aside>
      </div>
    </div>
  );
}
