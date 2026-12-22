import { requireAdmin } from "@/lib/guard";
import Link from "next/link";
import { AlertTriangle, Banknote, Mail, Package, ShoppingBag, Store, Users, Wallet } from "lucide-react";
import { Stat } from "@/components/portal/Stat";
import { DailyBars, StatusBars } from "@/components/portal/Charts";
import LocalDate from "@/components/layout/LocalDate";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin" };
const DAYS = 30;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export default async function AdminHome() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const since = new Date(Date.now() - DAYS * 86_400_000);
  since.setHours(0, 0, 0, 0);
  const [users, sellersPending, sellersApproved, products, orders, revenue, awaitingPayment, unread, recent, topSellers] = await Promise.all([
    db.user.count(), db.seller.count({ where: { status: "pending" } }), db.seller.count({ where: { status: "approved" } }), db.product.count(), db.order.count(),
    db.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "paid" } }),
    db.order.count({ where: { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } } }),
    db.contactMessage.count({ where: { handledAt: null } }),
    db.order.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, select: { orderNumber: true, status: true, totalAmount: true, createdAt: true, user: { select: { name: true } } } }),
    db.seller.findMany({ where: { status: "approved" }, orderBy: { totalSales: "desc" }, take: 5, select: { id: true, shopName: true, totalSales: true } }),
  ]);

  const perDay = new Map<string, number>();
  for (let i = 0; i < DAYS; i++) perDay.set(dayKey(new Date(since.getTime() + i * 86_400_000)), 0);
  const byStatus = new Map<string, number>();
  for (const o of recent) {
    if (o.status !== "cancelled" && o.status !== "returned") perDay.set(dayKey(o.createdAt), (perDay.get(dayKey(o.createdAt)) ?? 0) + Number(o.totalAmount));
    byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);
  }
  const attention = [
    { n: sellersPending, label: "sellers waiting for approval", href: "/admin/sellers", icon: Store },
    { n: awaitingPayment, label: "bKash/Nagad payments to verify", href: "/admin/orders", icon: Wallet },
    { n: unread, label: "unanswered messages", href: "/admin/messages", icon: Mail },
  ];
  const todo = attention.filter((a) => a.n > 0);
  const best = [...topSellers].sort((a, b) => Number(b.totalSales) - Number(a.totalSales)).slice(0, 5);

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue p-6 text-white shadow-lg md:p-8">
        <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-12 -top-16 h-64 w-64 text-white/10"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
        <p className="relative text-[12px] font-bold uppercase tracking-[0.18em] text-srizoni-gold">Srizoni admin</p>
        <h1 className="relative mt-1 text-[26px] font-extrabold leading-tight md:text-[32px]">Admin overview</h1>
        <p className="relative mt-1 max-w-xl text-[13px] text-white/85 md:text-[14px]">Sales, orders, sellers and everything waiting for you, in one place.</p>
      </section>
      <section aria-label="Needs attention" className={`rounded-2xl p-4 ${todo.length ? "border border-srizoni-orange/40 bg-srizoni-orange/[0.03]" : "bg-white"}`}>
        <h2 className="mb-2 flex items-center gap-2 text-[14px] font-extrabold text-srizoni-navy"><AlertTriangle size={16} className={todo.length ? "text-srizoni-orange" : "text-srizoni-green"} />{todo.length ? "Needs your attention" : "Nothing needs attention right now"}</h2>
        {todo.length ? (
          <ul className="grid gap-2 sm:grid-cols-3">
            {todo.map(({ n, label, href, icon: Icon }) => (
              <li key={href}><Link href={href} className="flex items-center gap-3 rounded-xl bg-white p-3 text-srizoni-ink hover:shadow-md"><Icon size={20} className="shrink-0 text-srizoni-orange" /><span className="text-[13px]"><b className="text-[18px] text-srizoni-orange">{n}</b> {label}</span></Link></li>
            ))}
          </ul>
        ) : <p className="text-[13px] text-srizoni-muted">New sellers, payments to verify and customer messages will show up here.</p>}
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Stat label="Customers & users" value={users} icon={Users} />
        <Stat label="Approved sellers" value={sellersApproved} tone="green" icon={Store} />
        <Stat label="Products" value={products} tone="orange" icon={Package} />
        <Stat label="Orders" value={orders} icon={ShoppingBag} />
        <Stat label="Paid revenue" value={formatPrice(Number(revenue._sum.totalAmount ?? 0))} tone="green" icon={Banknote} />
      </div>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="mb-3 font-extrabold text-srizoni-navy">Sales, last {DAYS} days <span className="text-[12px] font-medium text-srizoni-muted">(excluding cancelled and returned orders)</span></h2>
        <DailyBars days={Array.from(perDay.entries())} label={`Daily sales for the last ${DAYS} days`} />
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="mb-3 font-extrabold text-srizoni-navy">Orders by status</h2>
          {byStatus.size === 0 ? <p className="text-sm text-srizoni-muted">No orders in this period yet.</p> : <StatusBars counts={Array.from(byStatus.entries())} />}
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
          <h2 className="mb-3 font-extrabold text-srizoni-navy">Top sellers</h2>
          {best.length === 0 ? <p className="text-sm text-srizoni-muted">No approved sellers yet.</p> : (
            <ol className="space-y-2 text-[13px]">{best.map((s, i) => <li key={s.id} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-srizoni-navy text-[11px] font-bold text-white">{i + 1}</span><span className="min-w-0 flex-1 truncate">{s.shopName}</span><b>{formatPrice(Number(s.totalSales))}</b></li>)}</ol>
          )}
        </section>
      </div>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-srizoni-navy">Latest orders</h2><Link href="/admin/orders" className="text-[13px] font-semibold">All orders</Link></div>
        {recent.length === 0 ? <p className="text-sm text-srizoni-muted">No orders yet.</p> : (
          <ul className="divide-y divide-[#eee] text-[13px]">
            {recent.slice(0, 6).map((o) => (
              <li key={o.orderNumber} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div><b>{o.orderNumber}</b><div className="text-[12px] text-srizoni-muted">{o.user.name} · <LocalDate value={o.createdAt} /></div></div>
                <span className="rounded-full bg-srizoni-bg px-3 py-1 text-[12px] font-bold capitalize">{o.status}</span>
                <b className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
