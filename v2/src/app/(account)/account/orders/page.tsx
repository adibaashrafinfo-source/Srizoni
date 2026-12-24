import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import T from "@/components/layout/T";
import LocalDate from "@/components/layout/LocalDate";
import PaymentForm from "@/components/portal/PaymentForm";
import OrderTabs from "@/components/portal/OrderTabs";
import { ORDER_TABS, tabFromParam, tabOf, type OrderTabKey } from "@/lib/order-tabs";

export const metadata = { title: "Your orders" };

const STATUS_TONE: Record<string, string> = { pending: "bg-srizoni-gold/15 text-srizoni-gold-aa", confirmed: "bg-srizoni-blue/10 text-srizoni-blue", processing: "bg-srizoni-blue/10 text-srizoni-blue", shipped: "bg-srizoni-blue/10 text-srizoni-blue", delivered: "bg-srizoni-green/10 text-srizoni-green", cancelled: "bg-[#c0262d]/10 text-[#c0262d]", returned: "bg-[#c0262d]/10 text-[#c0262d]" };

export default async function OrdersPage({ searchParams }: { searchParams: { tab?: string } }) {
  const user = await requireUser();
  const tab = tabFromParam(typeof searchParams.tab === "string" ? searchParams.tab : undefined);
  const all = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { items: { include: { product: { select: { title: true, slug: true } } } } } });
  const counts = Object.fromEntries(ORDER_TABS.map((t) => [t.key, t.key === "all" ? all.length : all.filter((o) => tabOf(o.status) === t.key).length])) as Record<OrderTabKey, number>;
  const orders = tab === "all" ? all : all.filter((o) => tabOf(o.status) === tab);
  const empty: Record<OrderTabKey, string> = { all: "No orders yet.", processing: "Nothing is being prepared right now.", shipped: "No orders are on the way.", delivered: "No delivered orders yet.", returns: "No returned or cancelled orders." };
  return (
    <div>
      <h1 className="mb-3 text-[24px] font-extrabold text-srizoni-ink">Your orders</h1>
      <div className="mb-4"><OrderTabs active={tab} counts={counts} /></div>
      {orders.length === 0 ? <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-10 text-center text-sm text-dash-muted">{empty[tab]} {tab === "all" || tab === "processing" ? <Link href="/"><T k="Start shopping" /></Link> : <Link href="/account/orders">View all orders</Link>}</div> : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><Link href={`/account/orders/${o.orderNumber}`} className="font-bold">{o.orderNumber}</Link><div className="text-[12px] text-dash-muted"><LocalDate value={o.createdAt} /> · {o.paymentMethod.toUpperCase()} · <T k="payment" /> <T k={o.paymentStatus} /></div></div>
                <span className={`rounded-full px-3 py-1 text-[12px] font-bold capitalize ${STATUS_TONE[o.status]}`}><T k={o.status} /></span>
              </div>
              {o.paymentReference ? <div className="mt-2 text-[12px] text-dash-muted"><T k="TrxID {ref} from {sender}" v={{ ref: o.paymentReference, sender: o.paymentSender ?? "" }} /></div> : null}
              {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /> : null}
              <ul className="mt-3 space-y-1 text-[13px]">{o.items.map((i) => <li key={i.id} className="flex justify-between gap-3"><Link href={`/product/${i.product.slug}`} className="truncate">{i.product.title} × {i.quantity}</Link><span>{formatPrice(Number(i.totalPrice))}</span></li>)}</ul>
              <div className="mt-3 flex items-center justify-between border-t border-dash-line shadow-dash-xs pt-3 text-[14px]"><span className="flex flex-wrap items-center gap-2"><Link href={`/account/orders/${o.orderNumber}`} className="inline-flex items-center gap-1.5 rounded-full bg-srizoni-navy px-4 py-1.5 text-[12px] font-bold text-white hover:text-white">{o.status === "shipped" ? <span className="relative flex h-2 w-2" aria-hidden="true"><span className="absolute inline-flex h-full w-full rounded-full bg-srizoni-mint opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-srizoni-mint" /></span> : null}{o.status === "shipped" ? "Track live" : o.status === "delivered" ? "Details & returns" : "Track order"}</Link></span><span><span className="text-dash-muted"><T k="Total" /> </span><b className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</b></span></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
