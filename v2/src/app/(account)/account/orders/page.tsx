import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import T from "@/components/layout/T";
import LocalDate from "@/components/layout/LocalDate";
import PaymentForm from "@/components/portal/PaymentForm";
import OrderTabs from "@/components/portal/OrderTabs";
import ProductImage from "@/components/ui/ProductImage";
import { PackageOpen } from "lucide-react";
import StatusPill from "@/components/portal/StatusPill";
import PageHeader from "@/components/dash/PageHeader";
import { EmptyState } from "@/components/dash/Table";
import { btn } from "@/components/dash/ui";
import { ORDER_TABS, tabFromParam, tabOf, type OrderTabKey } from "@/lib/order-tabs";

export const metadata = { title: "Your orders" };


export default async function OrdersPage({ searchParams }: { searchParams: { tab?: string } }) {
  const user = await requireUser();
  const tab = tabFromParam(typeof searchParams.tab === "string" ? searchParams.tab : undefined);
  const all = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { items: { include: { product: { select: { title: true, slug: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } } } } } });
  const counts = Object.fromEntries(ORDER_TABS.map((t) => [t.key, t.key === "all" ? all.length : all.filter((o) => tabOf(o.status) === t.key).length])) as Record<OrderTabKey, number>;
  const orders = tab === "all" ? all : all.filter((o) => tabOf(o.status) === tab);
  const empty: Record<OrderTabKey, string> = { all: "No orders yet.", processing: "Nothing is being prepared right now.", shipped: "No orders are on the way.", delivered: "No delivered orders yet.", returns: "No returned or cancelled orders." };
  return (
    <div>
      <PageHeader title="Your orders" description="Track parcels, pay for a bKash or Nagad order, and return an item within 7 days of delivery." />
      <div className="mb-4"><OrderTabs active={tab} counts={counts} /></div>
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
          <EmptyState icon={PackageOpen} title={empty[tab]} action={tab === "all" || tab === "processing" ? <Link href="/" className={btn("primary", "sm")}><T k="Start shopping" /></Link> : <Link href="/account/orders" className={btn("secondary", "sm")}>View all orders</Link>} />
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="overflow-hidden rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dash-line px-5 py-3">
                <Link href={`/account/orders/${o.orderNumber}`} className="tap font-mono text-[15px] font-extrabold text-dash-ink hover:text-dash-accent">{o.orderNumber}</Link>
                <StatusPill status={o.status} />
                <span className="text-[12px] text-dash-muted"><LocalDate value={o.createdAt} /> · {o.paymentMethod.toUpperCase()} · <T k="payment" /> <T k={o.paymentStatus} /></span>
              </div>
              <div className="px-5 py-4">
                {o.paymentReference ? <p className="mb-2 text-[12px] text-dash-muted"><T k="TrxID {ref} from {sender}" v={{ ref: o.paymentReference, sender: o.paymentSender ?? "" }} /></p> : null}
                {o.paymentMethod !== "cod" && o.status !== "cancelled" && (o.paymentStatus === "pending" || o.paymentStatus === "failed") ? <div className="mb-3"><PaymentForm id={o.id} sender={o.paymentSender} reference={o.paymentReference} /></div> : null}
                <ul className="space-y-2.5 text-[13px]">
                  {o.items.map((i) => (
                    <li key={i.id}><Link href={`/product/${i.product.slug}`} className="flex items-center gap-3 text-dash-ink hover:text-dash-accent">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{i.product.images?.[0] ? <ProductImage src={i.product.images[0].imageUrl} alt="" sizes="48px" className="object-cover" /> : null}</span>
                      <span className="min-w-0 flex-1"><span className="line-clamp-1 font-medium">{i.product.title}</span><span className="text-[12px] text-dash-muted">Qty {i.quantity}</span></span>
                      <b>{formatPrice(Number(i.totalPrice))}</b>
                    </Link></li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dash-line bg-dash-subtle/40 px-5 py-3">
                <Link href={`/account/orders/${o.orderNumber}`} className={btn("accent", "sm")}>{o.status === "shipped" ? <span className="relative flex h-2 w-2" aria-hidden="true"><span className="absolute inline-flex h-full w-full rounded-full bg-dash-surface opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-dash-surface" /></span> : null}{o.status === "shipped" ? "Track live" : o.status === "delivered" ? "Details & returns" : "Track order"}</Link>
                <span className="text-[14px]"><span className="text-dash-muted"><T k="Total" /> </span><b className="text-[16px]">{formatPrice(Number(o.totalAmount))}</b></span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
