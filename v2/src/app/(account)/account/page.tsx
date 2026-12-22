import Link from "next/link";
import { CircleHelp, Heart, PackageCheck, RotateCcw as RotateIcon, Truck, Wallet } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import T from "@/components/layout/T";
import LocalDate from "@/components/layout/LocalDate";
import { Stat } from "@/components/portal/Stat";
import { ClipboardList, Clock, RotateCcw } from "lucide-react";
import { ORDER_TABS, tabOf } from "@/lib/order-tabs";

export const metadata = { title: "My account" };

const ACTIVE = ["pending", "confirmed", "processing", "shipped"] as const;

export default async function AccountPage() {
  const user = await requireUser();
  const [row, orders, seller, shipped, openReturns] = await Promise.all([
    db.user.findUnique({ where: { id: user.id } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { orderNumber: true, status: true, totalAmount: true, createdAt: true, paymentMethod: true, paymentStatus: true } }),
    db.seller.findUnique({ where: { userId: user.id } }),
    db.order.findMany({ where: { userId: user.id, status: "shipped" }, orderBy: { updatedAt: "desc" }, take: 3, select: { orderNumber: true, courier: true, trackingNumber: true, estimatedDelivery: true } }),
    db.returnRequest.count({ where: { userId: user.id, status: { in: ["requested", "approved", "escalated", "shipped_back", "received"] } } }),
  ]);
  const active = orders.filter((o) => (ACTIVE as readonly string[]).includes(o.status));
  const delivered = orders.filter((o) => o.status === "delivered");
  const spent = delivered.reduce((n, o) => n + Number(o.totalAmount), 0);
  const toPay = orders.filter((o) => o.paymentMethod !== "cod" && o.paymentStatus === "pending" && o.status !== "cancelled").length;
  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue p-6 text-white shadow-lg md:p-8">
        <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-12 -top-16 h-64 w-64 text-white/10"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
        <div className="relative flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-srizoni-gold text-[22px] font-extrabold text-srizoni-ink" aria-hidden="true">{(row?.name ?? "A").trim()[0]?.toUpperCase()}</span>
          <div className="min-w-0"><p className="text-[12px] font-bold uppercase tracking-[0.18em] text-srizoni-gold">Welcome back</p><h1 className="truncate text-[24px] font-extrabold leading-tight md:text-[30px]">Hello, {row?.name ?? ""}</h1><p className="truncate text-[13px] text-white/85">{row?.email}{row?.phone ? ` · ${row.phone}` : ""}</p></div>
        </div>
      </section>
      {shipped.length > 0 ? (
        <section aria-label="Parcels on the way" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
          <h2 className="mb-2 flex items-center gap-2 font-extrabold text-srizoni-ink"><span className="relative flex h-2.5 w-2.5" aria-hidden="true"><span className="absolute inline-flex h-full w-full rounded-full bg-srizoni-green opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-srizoni-green" /></span> On the way to you</h2>
          <ul className="divide-y divide-[#eee]">{shipped.map((o) => (
            <li key={o.orderNumber}><Link href={`/account/orders/${o.orderNumber}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-srizoni-ink"><span><b>{o.orderNumber}</b><span className="block text-[12px] text-srizoni-muted">{o.courier ?? "Courier"}{o.trackingNumber ? ` · ${o.trackingNumber}` : ""}{o.estimatedDelivery ? <> · expected <LocalDate value={o.estimatedDelivery} /></> : null}</span></span><span className="rounded-full bg-srizoni-navy px-4 py-1.5 text-[12px] font-bold text-white">Track live</span></Link></li>
          ))}</ul>
        </section>
      ) : null}
      {openReturns > 0 ? <Link href="/account/returns" className="flex items-center justify-between gap-3 rounded-2xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-[14px] text-srizoni-ink"><span><RotateCcw size={16} className="mr-1.5 inline text-srizoni-orange" aria-hidden="true" /><b>{openReturns}</b> {openReturns === 1 ? "return is" : "returns are"} in progress</span><span className="font-bold text-srizoni-orange">View</span></Link> : null}
      <section aria-label="Your orders" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-srizoni-ink">Your orders</h2><Link href="/account/orders" className="text-[13px] font-semibold">View all</Link></div>
        <ul className="grid grid-cols-5 gap-1 text-center">
          {ORDER_TABS.map((t) => {
            const Icon = { all: ClipboardList, processing: Clock, shipped: Truck, delivered: PackageCheck, returns: RotateCcw }[t.key];
            const n = t.key === "all" ? orders.length : orders.filter((o) => tabOf(o.status) === t.key).length;
            return (
              <li key={t.key}><Link href={t.key === "all" ? "/account/orders" : `/account/orders?tab=${t.key}`} className="relative flex flex-col items-center gap-1.5 rounded-xl px-1 py-2 text-srizoni-ink hover:bg-srizoni-bg">
                <span className="relative"><Icon size={24} aria-hidden="true" />{n > 0 && t.key !== "all" ? <span className="absolute -right-3 -top-2 min-w-[18px] rounded-full bg-srizoni-orange px-1 text-[10px] font-extrabold leading-[18px] text-white">{n}</span> : null}</span>
                <span className="text-[11px] font-semibold leading-tight sm:text-[13px]">{t.label}</span>
              </Link></li>
            );
          })}
        </ul>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total orders" value={orders.length} icon={ClipboardList} />
        <Stat label="On the way" value={active.length} tone="orange" icon={Truck} />
        <Stat label="Delivered" value={delivered.length} tone="green" icon={PackageCheck} />
        <Stat label="Spent on delivered orders" value={formatPrice(spent)} icon={Wallet} />
      </div>
      {toPay > 0 ? <div className="rounded-xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-[13px]"><Wallet size={16} className="mr-1 inline text-srizoni-orange" /> <T k={toPay > 1 ? "{n} orders are waiting for payment verification." : "1 order is waiting for payment verification."} v={{ n: toPay }} /> <Link href="/account/orders" className="font-semibold"><T k="Check TrxID details" /></Link></div> : null}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-srizoni-navy"><T k="Recent orders" /></h2><Link href="/account/orders" className="text-[13px] font-semibold"><T k="View all" /></Link></div>
        {orders.length === 0 ? <p className="text-sm text-srizoni-muted"><T k="No orders yet." /> <Link href="/"><T k="Start shopping" /></Link></p> : (
          <ul className="divide-y divide-[#eee]">
            {orders.slice(0, 5).map((o) => (
              <li key={o.orderNumber} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[14px]">
                <div><Link href={`/account/orders/${o.orderNumber}`} className="font-bold">{o.orderNumber}</Link><div className="text-[12px] text-srizoni-muted"><LocalDate value={o.createdAt} /></div></div>
                <span className="rounded-full bg-srizoni-bg px-3 py-1 text-[12px] font-bold capitalize"><T k={o.status} /></span>
                <b className="text-srizoni-orange">{formatPrice(Number(o.totalAmount))}</b>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/account/support" className="flex items-center gap-3 rounded-2xl bg-white p-5 text-srizoni-ink shadow-sm ring-1 ring-black/5 hover:shadow-md"><CircleHelp className="text-srizoni-blue" /><span className="text-[14px] font-semibold">Help &amp; support</span></Link>
        <Link href="/account/wishlist" className="flex items-center gap-3 rounded-2xl bg-white p-5 text-srizoni-ink shadow-sm ring-1 ring-black/5 hover:shadow-md"><Heart className="text-srizoni-pink" /><span className="text-[14px] font-semibold"><T k="My wishlist" /></span></Link>
        <div className="flex items-center gap-3 rounded-2xl bg-white p-5"><PackageCheck className="shrink-0 text-srizoni-green" />
          {seller ? <span className="text-[13px]"><b>{seller.shopName}</b> — {seller.status === "approved" ? <Link href="/seller" className="font-semibold"><T k="Seller dashboard" /></Link> : <span className="font-semibold text-srizoni-orange"><T k={seller.status === "pending" ? "awaiting approval" : "suspended"} /></span>}</span> : <Link href="/sell" className="text-[14px] font-semibold"><T k="Open your shop" /></Link>}
        </div>
      </section>
      <p className="text-center text-[13px] text-srizoni-muted"><Link href="/privacy" className="font-semibold"><T k="Privacy policy" /></Link> · <Link href="/account/delete" className="font-semibold text-srizoni-pink"><T k="Delete my account" /></Link></p>
    </div>
  );
}
