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
import ProductImage from "@/components/ui/ProductImage";
import { ChevronRight } from "lucide-react";
import Tasks from "@/components/dash/Tasks";
import StatusPill from "@/components/portal/StatusPill";
import { card } from "@/components/dash/ui";
import { ago } from "@/lib/series";

export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";
const STEPS = ["Ordered", "Confirmed", "Shipped", "Delivered"];

const ACTIVE = ["pending", "confirmed", "processing", "shipped"] as const;

export default async function AccountPage() {
  const user = await requireUser();
  const [row, orders, seller, shipped, openReturns] = await Promise.all([
    db.user.findUnique({ where: { id: user.id } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { orderNumber: true, status: true, totalAmount: true, createdAt: true, paymentMethod: true, paymentStatus: true, _count: { select: { items: true } }, items: { take: 1, select: { product: { select: { title: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } } } } } }),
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
      <div className="mb-1 flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-[22px] font-extrabold text-dash-accent" aria-hidden="true">{(row?.name ?? "A").trim()[0]?.toUpperCase()}</span>
        <div className="min-w-0"><p className="text-[13px] font-medium text-dash-muted">Welcome back</p><h1 className="truncate text-[24px] font-extrabold leading-tight tracking-tight text-dash-ink md:text-[26px]">Hello, {row?.name ?? ""}</h1><p className="truncate text-[13px] text-dash-muted">{row?.email}{row?.phone ? ` · ${row.phone}` : ""}</p></div>
      </div>
      {shipped.length > 0 ? (
        <section aria-label="Parcels on the way" className="overflow-hidden rounded-2xl bg-gradient-to-br from-srizoni-orange-dark to-srizoni-orange text-white shadow-dash-sm">
          {shipped.map((o, k) => (
            <Link key={o.orderNumber} href={`/account/orders/${o.orderNumber}`} className={`flex flex-wrap items-center gap-4 p-5 text-white hover:text-white ${k ? "border-t border-white/20" : ""}`}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-dash-surface/15"><Truck size={22} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-white/90">{k === 0 ? "On its way to you" : "Also on the way"}</p>
                <p className="text-[18px] font-extrabold leading-tight">{o.estimatedDelivery ? <>Arriving <LocalDate value={o.estimatedDelivery} /></> : "Shipped"}</p>
                <p className="truncate text-[13px] text-white/90">{o.orderNumber} · {o.courier ?? "Courier"}{o.trackingNumber ? ` · ${o.trackingNumber}` : ""}</p>
                <ol aria-label="Progress" className="mt-3 flex max-w-md gap-1.5">{STEPS.map((st, i) => <li key={st} className="flex-1"><span className={`block h-1.5 rounded-full ${i < 3 ? "bg-dash-surface" : "bg-dash-surface/30"}`} /><span className="mt-1 block text-[11px] text-white/90">{st}</span></li>)}</ol>
              </div>
              <span className="inline-flex h-10 items-center gap-1 rounded-xl bg-dash-surface px-4 text-[13px] font-bold text-dash-warning">Track live<ChevronRight size={15} aria-hidden="true" /></span>
            </Link>
          ))}
        </section>
      ) : null}
      {openReturns > 0 || toPay > 0 ? (
        <section aria-label="Needs your attention" className={`${card} p-4`}>
          <Tasks tasks={[
            { n: toPay, label: `order${toPay === 1 ? " is" : "s are"} waiting for payment verification`, href: "/account/orders", cta: "Check TrxID", icon: Wallet },
            { n: openReturns, label: `return${openReturns === 1 ? " is" : "s are"} in progress`, href: "/account/returns", cta: "View", icon: RotateCcw, tone: "info" },
          ]} />
        </section>
      ) : null}
      <section aria-label="Your orders" className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-[16px] font-bold">Your orders</h2><Link href="/account/orders" className="tap text-[13px] font-semibold text-dash-accent">View all</Link></div>
        <ul className="grid grid-cols-5 gap-1 text-center">
          {ORDER_TABS.map((t) => {
            const Icon = { all: ClipboardList, processing: Clock, shipped: Truck, delivered: PackageCheck, returns: RotateCcw }[t.key];
            const n = t.key === "all" ? orders.length : orders.filter((o) => tabOf(o.status) === t.key).length;
            return (
              <li key={t.key}><Link href={t.key === "all" ? "/account/orders" : `/account/orders?tab=${t.key}`} className="relative flex flex-col items-center gap-1.5 rounded-xl px-1 py-3 text-dash-ink hover:bg-dash-subtle hover:text-dash-accent">
                <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-dash-accent-soft text-dash-accent"><Icon size={22} aria-hidden="true" />{n > 0 && t.key !== "all" ? <span className="absolute -right-2 -top-2 min-w-[18px] rounded-full bg-dash-cta px-1 text-[10px] font-extrabold leading-[18px] text-dash-on-fill">{n}</span> : null}</span>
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
      <section className={card}>
        <div className="flex items-center justify-between px-5 pb-2 pt-4"><h2 className="text-[16px] font-bold"><T k="Recent orders" /></h2><Link href="/account/orders" className="tap text-[13px] font-semibold text-dash-accent"><T k="View all" /></Link></div>
        {orders.length === 0 ? <p className="px-5 pb-6 text-sm text-dash-muted"><T k="No orders yet." /> <Link href="/"><T k="Start shopping" /></Link></p> : (
          <ul>
            {orders.slice(0, 5).map((o) => {
              const first = o.items[0]?.product; const more = (o._count?.items ?? o.items.length) - 1;
              return (
                <li key={o.orderNumber} className="border-t border-dash-line">
                  <Link href={`/account/orders/${o.orderNumber}`} className="flex items-center gap-3 px-5 py-3 text-[13px] text-dash-ink hover:bg-dash-subtle/60 hover:text-dash-ink">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{first?.images[0] ? <ProductImage src={first.images[0].imageUrl} alt="" sizes="48px" className="object-cover" /> : null}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{first?.title ?? o.orderNumber}{more > 0 ? <span className="font-normal text-dash-muted"> + {more} more</span> : null}</span><span className="text-[12px] text-dash-muted">{o.orderNumber} · {ago(o.createdAt)}</span></span>
                    <span className="hidden sm:block"><StatusPill status={o.status} /></span>
                    <b className="w-20 text-right">{formatPrice(Number(o.totalAmount))}</b>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/account/support" className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 text-dash-ink hover:shadow-dash-sm"><span className="grid h-10 w-10 place-items-center rounded-xl bg-dash-info-soft text-dash-info"><CircleHelp size={20} aria-hidden="true" /></span><span className="text-[14px] font-semibold">Help &amp; support</span></Link>
        <Link href="/account/wishlist" className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 text-dash-ink hover:shadow-dash-sm"><span className="grid h-10 w-10 place-items-center rounded-xl bg-dash-danger-soft text-dash-danger"><Heart size={20} aria-hidden="true" /></span><span className="text-[14px] font-semibold"><T k="My wishlist" /></span></Link>
        <div className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-dash-success-soft text-dash-success"><PackageCheck size={20} aria-hidden="true" /></span>
          {seller ? <span className="text-[13px]"><b>{seller.shopName}</b> — {seller.status === "approved" ? <Link href="/seller" className="font-semibold"><T k="Seller dashboard" /></Link> : <span className="font-semibold text-dash-warning"><T k={seller.status === "pending" ? "awaiting approval" : "suspended"} /></span>}</span> : <Link href="/sell" className="tap text-[14px] font-semibold"><T k="Open your shop" /></Link>}
        </div>
      </section>
      <p className="text-center text-[13px] text-dash-muted"><Link href="/privacy" className="font-semibold"><T k="Privacy policy" /></Link> · <Link href="/account/delete" className="font-semibold text-dash-danger"><T k="Delete my account" /></Link></p>
    </div>
  );
}
