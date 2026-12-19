import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import T from "@/components/layout/T";
import LocalDate from "@/components/layout/LocalDate";
import OrderTimeline from "@/components/portal/OrderTimeline";
import PaymentForm from "@/components/portal/PaymentForm";
import CancelOrderButton from "@/components/portal/CancelOrderButton";

export const metadata = { title: "Track order" };

type Address = { fullName?: string; phone?: string; address?: string; district?: string; division?: string };

export default async function OrderTrackPage({ params }: { params: { orderNumber: string } }) {
  const user = await requireUser();
  const o = await db.order.findFirst({ where: { orderNumber: params.orderNumber, userId: user.id }, include: { events: { orderBy: { createdAt: "asc" } }, items: { include: { product: { select: { title: true, slug: true } } } } } });
  if (!o) notFound();
  const a = (o.shippingAddress ?? {}) as Address;
  const addr = [a.address, a.district, a.division].filter(Boolean).join(", ");
  const row = "flex justify-between text-[14px]";
  const canCancel = o.status === "pending" || o.status === "confirmed";
  // Returns are handled by the support team: delivered orders get 7 days (the policy shown on every product page).
  const deliveredAt = o.events.filter((e) => e.status === "delivered").pop()?.createdAt ?? o.updatedAt;
  const canReturn = o.status === "delivered" && Date.now() - new Date(deliveredAt).getTime() <= 7 * 86_400_000;
  const help = `/contact?subject=${encodeURIComponent(`Return request for ${o.orderNumber}`)}`;
  return (
    <div className="space-y-4">
      <div><Link href="/account/orders" className="text-[13px]"><T k="← My orders" /></Link><h1 className="mt-1 text-[22px] font-extrabold text-srizoni-navy"><T k="Order {n}" v={{ n: o.orderNumber }} /></h1><p className="text-[13px] text-srizoni-muted"><T k="Placed" /> <LocalDate value={o.createdAt} style="datetime" /> · {o.paymentMethod.toUpperCase()} · <T k="payment" /> <T k={o.paymentStatus} /></p></div>
      <section className="rounded-2xl bg-white p-5"><OrderTimeline status={o.status} events={o.events} placedAt={o.createdAt} /></section>
      {canCancel ? <section className="rounded-2xl bg-white p-5"><p className="mb-2 text-[13px] text-srizoni-muted"><T k="Changed your mind? You can cancel until we start packing your order." /></p><CancelOrderButton id={o.id} /></section> : null}
      {canReturn ? <section className="rounded-2xl bg-white p-5 text-[13px]"><T k="Not happy with something? You can ask for a return within 7 days of delivery." /> <Link href={help} className="font-bold underline"><T k="Request a return" /></Link></section> : null}
      {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <section className="rounded-2xl bg-white p-5"><PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /></section> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl bg-white p-5"><h2 className="mb-2 font-extrabold text-srizoni-navy"><T k="Delivery address" /></h2><p className="text-[14px] font-semibold">{a.fullName}</p><p className="text-[13px] text-srizoni-muted">{a.phone}</p><p className="mt-1 text-[13px]">{addr || "—"}</p></section>
        <section className="space-y-2 rounded-2xl bg-white p-5"><h2 className="mb-2 font-extrabold text-srizoni-navy"><T k="Payment summary" /></h2>
          <div className={row}><span className="text-srizoni-muted"><T k="Subtotal" /></span><span>{formatPrice(Number(o.subtotal))}</span></div>
          <div className={row}><span className="text-srizoni-muted"><T k="Shipping" /></span><span>{Number(o.shippingFee) === 0 ? <T k="Free" /> : formatPrice(Number(o.shippingFee))}</span></div>
          {Number(o.discountAmount) > 0 ? <div className={row}><span className="text-srizoni-muted"><T k="Discount" /></span><span className="text-srizoni-green">-{formatPrice(Number(o.discountAmount))}</span></div> : null}
          <div className={`${row} border-t border-[#eee] pt-2 font-bold`}><span><T k="Total" /></span><span className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</span></div>
          {o.paymentReference ? <p className="text-[12px] text-srizoni-muted"><T k="TrxID {ref} from {sender}" v={{ ref: o.paymentReference, sender: o.paymentSender ?? "" }} /></p> : null}
        </section>
      </div>
      <section className="rounded-2xl bg-white p-5"><h2 className="mb-2 font-extrabold text-srizoni-navy"><T k="Items" /></h2>
        <ul className="divide-y divide-[#eee] text-[14px]">{o.items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-2"><Link href={`/product/${i.product.slug}`} className="truncate">{i.product.title} × {i.quantity}</Link><span>{formatPrice(Number(i.totalPrice))}</span></li>)}</ul>
      </section>
    </div>
  );
}
