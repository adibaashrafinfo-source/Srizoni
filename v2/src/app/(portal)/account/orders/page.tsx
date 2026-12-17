import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import PaymentForm from "@/components/portal/PaymentForm";

export const metadata = { title: "My orders" };

const STATUS_TONE: Record<string, string> = { pending: "bg-srizoni-gold/15 text-srizoni-gold", confirmed: "bg-srizoni-blue/10 text-srizoni-blue", processing: "bg-srizoni-blue/10 text-srizoni-blue", shipped: "bg-srizoni-blue/10 text-srizoni-blue", delivered: "bg-srizoni-green/10 text-srizoni-green", cancelled: "bg-[#c0262d]/10 text-[#c0262d]", returned: "bg-[#c0262d]/10 text-[#c0262d]" };

export default async function OrdersPage() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50, include: { items: { include: { product: { select: { title: true, slug: true } } } } } });
  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">My orders</h1>
      {orders.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center text-sm text-srizoni-muted">No orders yet. <Link href="/">Start shopping</Link></div> : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="rounded-2xl bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><Link href={`/account/orders/${o.orderNumber}`} className="font-bold">{o.orderNumber}</Link><div className="text-[12px] text-srizoni-muted">{o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {o.paymentMethod.toUpperCase()} · payment {o.paymentStatus}</div></div>
                <span className={`rounded-full px-3 py-1 text-[12px] font-bold capitalize ${STATUS_TONE[o.status]}`}>{o.status}</span>
              </div>
              {o.paymentReference ? <div className="mt-2 text-[12px] text-srizoni-muted">TrxID <b className="text-srizoni-ink">{o.paymentReference}</b> from {o.paymentSender}</div> : null}
              {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /> : null}
              <ul className="mt-3 space-y-1 text-[13px]">{o.items.map((i) => <li key={i.id} className="flex justify-between gap-3"><Link href={`/product/${i.product.slug}`} className="truncate">{i.product.title} × {i.quantity}</Link><span>{formatPrice(Number(i.totalPrice))}</span></li>)}</ul>
              <div className="mt-3 flex items-center justify-between border-t border-[#eee] pt-3 text-[14px]"><Link href={`/account/orders/${o.orderNumber}`} className="text-[13px] font-semibold">Track order →</Link><span><span className="text-srizoni-muted">Total </span><b className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</b></span></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
