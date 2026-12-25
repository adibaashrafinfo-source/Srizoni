import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { Mail, PackageX, ShoppingBag, Store, Undo2, UserPlus, Users, Wallet, Banknote, Receipt, Package } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { ago, daily, windows } from "@/lib/series";
import PageHeader from "@/components/dash/PageHeader";
import Period, { readDays } from "@/components/dash/Period";
import Kpi, { change } from "@/components/dash/Kpi";
import AreaChart from "@/components/dash/AreaChart";
import Donut from "@/components/dash/Donut";
import Tasks from "@/components/dash/Tasks";
import StatusPill from "@/components/portal/StatusPill";
import { card } from "@/components/dash/ui";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic"; // the greeting, the date and the period are for today
const OUT = ["cancelled", "returned"];

export default async function AdminHome({ searchParams }: { searchParams: { days?: string } }) {
  const me = await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const days = readDays(searchParams.days);
  const { prevStart } = windows(days);
  const [orders, newUsers, sellersPending, payments, returnsOpen, unread, outOfStock, latest, topSellers, topProducts, customers, sellers, productCount, paid] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: prevStart } }, select: { status: true, totalAmount: true, createdAt: true } }),
    db.user.findMany({ where: { role: "customer", createdAt: { gte: prevStart } }, select: { createdAt: true } }),
    db.seller.count({ where: { status: "pending" } }),
    db.order.count({ where: { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } } }),
    db.returnRequest.count({ where: { status: { in: ["escalated", "received"] } } }),
    db.contactMessage.count({ where: { handledAt: null } }),
    db.product.count({ where: { isActive: true, stockQuantity: 0 } }),
    db.order.findMany({ orderBy: { id: "desc" }, take: 6, select: { orderNumber: true, status: true, totalAmount: true, createdAt: true, paymentMethod: true, user: { select: { name: true } } } }),
    db.seller.findMany({ where: { status: "approved" }, orderBy: { totalSales: "desc" }, take: 5, select: { id: true, shopName: true, totalSales: true, _count: { select: { products: true } } } }),
    db.product.findMany({ where: { isActive: true }, orderBy: { soldCount: "desc" }, take: 5, select: { id: true, title: true, soldCount: true, price: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
    db.user.count({ where: { role: "customer" } }), db.seller.count({ where: { status: "approved" } }), db.product.count(),
    db.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "paid" } }),
  ]);

  const counted = orders.filter((o) => !OUT.includes(o.status));
  const sales = daily(counted, (o) => o.createdAt, (o) => Number(o.totalAmount), days);
  const count = daily(counted, (o) => o.createdAt, () => 1, days);
  const people = daily(newUsers, (u) => u.createdAt, () => 1, days);
  const aov = count.sum ? sales.sum / count.sum : 0, prevAov = count.prevSum ? sales.prevSum / count.prevSum : 0;
  const byStatus: Record<string, number> = {};
  const { start } = windows(days);
  for (const o of orders) if (o.createdAt >= start) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
  const best = [...sales.cur].map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0])[0];
  const compare = `vs previous ${days} days`;
  const topMax = Math.max(1, ...topSellers.map((s) => Number(s.totalSales)));

  const now = new Date();
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Dhaka" });
  const hour = Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Dhaka" }));
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const first = (me.name ?? "Admin").trim().split(/\s+/)[0];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow={today} title={`${greet}, ${first}`} description="Sales, orders, sellers and everything waiting for you, in one place." actions={<Period days={days} base="/admin" />} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Sales" icon={Banknote} value={formatPrice(sales.sum)} delta={change(sales.sum, sales.prevSum)} isNew={sales.sum > 0} compare={compare} spark={sales.cur} />
        <Kpi label="Orders" icon={ShoppingBag} value={count.sum.toLocaleString("en-IN")} delta={change(count.sum, count.prevSum)} isNew={count.sum > 0} compare={compare} spark={count.cur} />
        <Kpi label="Average order" icon={Receipt} value={formatPrice(aov)} delta={change(aov, prevAov)} isNew={aov > 0} compare={compare} />
        <Kpi label="New customers" icon={UserPlus} value={people.sum.toLocaleString("en-IN")} delta={change(people.sum, people.prevSum)} isNew={people.sum > 0} compare={compare} spark={people.cur} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section className={`${card} p-5`}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div><h2 className="text-[16px] font-bold">Sales, last {days} days</h2><p className="text-[13px] text-dash-muted">{best && best[0] > 0 ? `Best day ${sales.labels[best[1]]}: ${formatPrice(best[0])}` : "No sales in this period yet"} · cancelled and returned orders left out</p></div>
            <p className="flex items-center gap-3 text-[12px] text-dash-muted"><span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-dash-accent" aria-hidden="true" />This period</span><span className="inline-flex items-center gap-1.5"><span className="h-0 w-4 border-t-2 border-dashed border-dash-muted/60" aria-hidden="true" />Before</span></p>
          </div>
          <AreaChart points={sales.labels.map((label, i) => ({ label, value: sales.cur[i] }))} previous={sales.prev} summary={`Sales over the last ${days} days: ${formatPrice(sales.sum)} in total, against ${formatPrice(sales.prevSum)} in the ${days} days before.`} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="text-[16px] font-bold">Needs you today</h2>
          <p className="mb-3 text-[13px] text-dash-muted">Jobs waiting for an admin.</p>
          <Tasks tasks={[
            { n: payments, label: `bKash/Nagad payment${payments === 1 ? "" : "s"} to verify`, href: "/admin/orders?status=payment", cta: "Review", icon: Wallet },
            { n: sellersPending, label: `seller${sellersPending === 1 ? "" : "s"} waiting for approval`, href: "/admin/sellers", cta: "Open", icon: Store, tone: "info" },
            { n: returnsOpen, label: `return${returnsOpen === 1 ? "" : "s"} to decide or refund`, href: "/admin/returns", cta: "Decide", icon: Undo2, tone: "danger" },
            { n: unread, label: `unanswered message${unread === 1 ? "" : "s"}`, href: "/admin/messages", cta: "Reply", icon: Mail, tone: "info" },
            { n: outOfStock, label: `product${outOfStock === 1 ? "" : "s"} out of stock`, href: "/admin/products?view=out", cta: "See", icon: PackageX, tone: "danger" },
          ]} />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section className={card}>
          <div className="flex items-center justify-between px-5 pb-2 pt-4"><h2 className="text-[16px] font-bold">Latest orders</h2><Link href="/admin/orders" className="tap text-[13px] font-semibold text-dash-accent">All orders</Link></div>
          {latest.length === 0 ? <p className="px-5 pb-6 text-[13px] text-dash-muted">No orders yet.</p> : (
            <>
            <ul className="sm:hidden">{latest.map((o) => (
              <li key={o.orderNumber} className="border-t border-dash-line"><Link href={`/admin/orders?q=${o.orderNumber}`} className="flex items-center gap-3 px-5 py-3 text-[13px] text-dash-ink hover:bg-dash-subtle/60 hover:text-dash-ink">
                <span className="min-w-0 flex-1"><b className="block">{o.orderNumber}</b><span className="block truncate text-[12px] text-dash-muted">{o.user.name} · {ago(o.createdAt)}</span></span>
                <span className="flex flex-col items-end gap-1"><b>{formatPrice(Number(o.totalAmount))}</b><StatusPill status={o.status} /></span>
              </Link></li>
            ))}</ul>
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[520px] text-left text-[13px]">
                <thead className="text-[12px] text-dash-muted"><tr><th className="px-5 py-2 font-semibold">Order</th><th className="px-3 py-2 font-semibold">Customer</th><th className="px-3 py-2 font-semibold">Placed</th><th className="px-3 py-2 font-semibold">Status</th><th className="px-5 py-2 text-right font-semibold">Total</th></tr></thead>
                <tbody>
                  {latest.map((o) => (
                    <tr key={o.orderNumber} className="border-t border-dash-line hover:bg-dash-subtle/60">
                      <td className="px-5 py-3"><Link href={`/admin/orders?q=${o.orderNumber}`} className="font-bold text-dash-ink hover:text-dash-accent">{o.orderNumber}</Link><div className="text-[12px] uppercase text-dash-muted">{o.paymentMethod}</div></td>
                      <td className="px-3 py-3">{o.user.name}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-dash-muted">{ago(o.createdAt)}</td>
                      <td className="px-3 py-3"><StatusPill status={o.status} /></td>
                      <td className="px-5 py-3 text-right font-bold">{formatPrice(Number(o.totalAmount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
        <section className={`${card} p-5`}>
          <h2 className="text-[16px] font-bold">Orders by status</h2>
          <p className="mb-4 text-[13px] text-dash-muted">Placed in the last {days} days</p>
          <Donut counts={byStatus} />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[16px] font-bold">Top sellers</h2><Link href="/admin/sellers" className="tap text-[13px] font-semibold text-dash-accent">All sellers</Link></div>
          {topSellers.length === 0 ? <p className="text-[13px] text-dash-muted">No approved sellers yet.</p> : (
            <ol className="space-y-3">{topSellers.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 text-[13px]">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-[12px] font-extrabold text-dash-accent">{i + 1}</span>
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className="truncate font-semibold">{s.shopName}</span><b>{formatPrice(Number(s.totalSales))}</b></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-dash-subtle"><div className="h-full rounded-full bg-dash-accent" style={{ width: `${(Number(s.totalSales) / topMax) * 100}%` }} /></div><div className="mt-0.5 text-[11px] text-dash-muted">{s._count.products} products · all-time sales</div></div>
              </li>
            ))}</ol>
          )}
        </section>
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[16px] font-bold">Best-selling products</h2><Link href="/admin/products" className="tap text-[13px] font-semibold text-dash-accent">All products</Link></div>
          <ul className="space-y-2.5">{topProducts.map((p) => (
            <li key={p.id}><Link href={`/admin/products/${p.id}/edit`} className="flex items-center gap-3 rounded-xl p-1 text-[13px] text-dash-ink hover:bg-dash-subtle hover:text-dash-ink">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-dash-subtle">{p.images[0] ? <ProductImage src={p.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.title}</span><span className="text-[12px] text-dash-muted">{p.soldCount.toLocaleString("en-IN")} sold</span></span>
              <b>{formatPrice(Number(p.price))}</b>
            </Link></li>
          ))}</ul>
        </section>
      </div>

      <section aria-label="Marketplace at a glance" className={`${card} grid grid-cols-2 divide-dash-line p-1 sm:grid-cols-4 sm:divide-x`}>
        {[{ icon: Users, label: "Customers", v: customers.toLocaleString("en-IN"), href: "/admin/users?role=customer" }, { icon: Store, label: "Approved sellers", v: String(sellers), href: "/admin/sellers" }, { icon: Package, label: "Products", v: productCount.toLocaleString("en-IN"), href: "/admin/products" }, { icon: Banknote, label: "Paid revenue, all time", v: formatPrice(Number(paid._sum.totalAmount ?? 0)), href: "/admin/payouts" }].map((x) => (
          <Link key={x.label} href={x.href} className="flex items-center gap-3 rounded-xl px-4 py-3 text-dash-ink hover:bg-dash-subtle hover:text-dash-ink"><x.icon size={18} aria-hidden="true" className="text-dash-muted" /><span><span className="block text-[12px] text-dash-muted">{x.label}</span><b className="text-[16px]">{x.v}</b></span></Link>
        ))}
      </section>
    </div>
  );
}
