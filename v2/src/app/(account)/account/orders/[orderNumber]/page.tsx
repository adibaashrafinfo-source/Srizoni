import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Undo2 } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import LiveTracking from "@/components/portal/LiveTracking";
import PaymentForm from "@/components/portal/PaymentForm";
import CancelOrderButton from "@/components/portal/CancelOrderButton";
import { STATUS_INFO, RETURN_WINDOW_DAYS, returnDeadline, returnableQty, type ReturnStatusKey } from "@/lib/returns";
import { toTracking } from "@/lib/tracking";

export const metadata = { title: "Track order" };

type Address = { fullName?: string; phone?: string; address?: string; district?: string; division?: string };

export default async function OrderTrackPage({ params }: { params: { orderNumber: string } }) {
  const user = await requireUser();
  const o = await db.order.findFirst({
    where: { orderNumber: params.orderNumber, userId: user.id },
    include: {
      events: { orderBy: { createdAt: "asc" } },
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
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link href="/account/orders" className="inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Your orders</Link>
        <h1 className="mt-1 text-[24px] font-extrabold text-srizoni-ink">Order {o.orderNumber}</h1>
        <p className="text-[13px] text-dash-muted">Placed <LocalDate value={o.createdAt} style="datetime" /> · {o.paymentMethod.toUpperCase()} · payment {o.paymentStatus}</p>
      </div>

      <LiveTracking orderNumber={o.orderNumber} initial={toTracking(o)} />

      {canCancel ? <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><p className="mb-2 text-[13px] text-dash-muted">Changed your mind? You can cancel until we start packing your order.</p><CancelOrderButton id={o.id} /></section> : null}
      {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /></section> : null}

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-1 font-extrabold text-srizoni-ink">Items</h2>
        {o.status === "delivered" ? <p className="mb-3 text-[12px] text-dash-muted">{returnOpen ? <>Return window open until <b><LocalDate value={deadline} /></b> ({RETURN_WINDOW_DAYS} days after delivery). Your request goes to the seller; Srizoni steps in if you disagree.</> : "The return window for this order has ended."}</p> : null}
        <ul className="divide-y divide-[#eee]">
          {o.items.map((i) => {
            const left = returnableQty(i.quantity, i.returns);
            return (
              <li key={i.id} className="flex gap-3 py-3">
                <Link href={`/product/${i.product.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-srizoni-bg">{i.product.images[0] ? <Image src={i.product.images[0].imageUrl} alt="" fill sizes="64px" className="object-cover" unoptimized /> : null}</Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${i.product.slug}`} className="line-clamp-2 text-[14px] font-semibold text-srizoni-ink">{i.product.title}</Link>
                  <p className="text-[12px] text-dash-muted">Qty {i.quantity} · {formatPrice(Number(i.totalPrice))}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {i.returns.map((r) => <Link key={r.rma} href={`/account/returns/${r.rma}`} className={`rounded-full px-3 py-1 text-[11px] font-bold ${STATUS_INFO[r.status as ReturnStatusKey].tone}`}>Return {r.rma}: {STATUS_INFO[r.status as ReturnStatusKey].label}</Link>)}
                    {returnOpen && left > 0 ? <Link href={`/account/returns/new?item=${i.id}`} className="inline-flex items-center gap-1 rounded-full border border-srizoni-navy px-3 py-1 text-[12px] font-bold text-srizoni-navy hover:bg-srizoni-bg"><Undo2 size={13} aria-hidden="true" /> Return item</Link> : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-srizoni-ink">Delivery address</h2><p className="text-[14px] font-semibold">{a.fullName}</p><p className="text-[13px] text-dash-muted">{a.phone}</p><p className="mt-1 text-[13px]">{addr || "—"}</p></section>
        <section className="space-y-2 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-2 font-extrabold text-srizoni-ink">Payment summary</h2>
          <div className={row}><span className="text-dash-muted">Subtotal</span><span>{formatPrice(Number(o.subtotal))}</span></div>
          <div className={row}><span className="text-dash-muted">Shipping</span><span>{Number(o.shippingFee) === 0 ? "Free" : formatPrice(Number(o.shippingFee))}</span></div>
          {Number(o.discountAmount) > 0 ? <div className={row}><span className="text-dash-muted">Discount</span><span className="text-srizoni-green">-{formatPrice(Number(o.discountAmount))}</span></div> : null}
          <div className={`${row} border-t border-dash-line shadow-dash-xs pt-2 font-bold`}><span>Total</span><span className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</span></div>
          {o.paymentReference ? <p className="text-[12px] text-dash-muted">TrxID {o.paymentReference} from {o.paymentSender ?? ""}</p> : null}
        </section>
      </div>
      <p className="text-center text-[13px] text-dash-muted">Need help with this order? <Link href="/account/support" className="font-semibold">Help &amp; support</Link> · <Link href={help} className="font-semibold">Contact us</Link></p>
    </div>
  );
}
