import Image from "next/image";
import Link from "next/link";
import { Clock, PackageCheck, Search, ShoppingBag, Truck, Wallet } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import OrderActions from "@/components/portal/OrderActions";
import StatusPill from "@/components/portal/StatusPill";

export const metadata = { title: "Orders" };
const PER = 20;
const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"] as const;
type Tab = "all" | "payment" | (typeof STATUSES)[number];
const TABS: { key: Tab; label: string }[] = [{ key: "all", label: "All" }, { key: "payment", label: "Payment to confirm" }, ...STATUSES.map((s) => ({ key: s, label: s[0].toUpperCase() + s.slice(1) }))];
const AWAITING: Prisma.OrderWhereInput = { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } };
const PAY: Record<string, string> = { paid: "bg-green-100 text-green-900", pending: "bg-amber-100 text-amber-900", failed: "bg-red-100 text-red-900", refunded: "bg-gray-200 text-gray-800" };
const METHOD: Record<string, string> = { cod: "Cash on delivery", bkash: "bKash", nagad: "Nagad" };
const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" });
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
type Address = { fullName?: string; phone?: string; division?: string; district?: string; address?: string };

export default async function AdminOrders({ searchParams }: { searchParams: { status?: string; q?: string; page?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const tab: Tab = (TABS.some((t) => t.key === searchParams.status) ? searchParams.status : "all") as Tab;
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = Math.min(500, Math.max(1, Math.floor(Number(searchParams.page)) || 1));
  const search: Prisma.OrderWhereInput = q ? { OR: [{ orderNumber: { contains: q } }, { paymentReference: { contains: q } }, { user: { name: { contains: q } } }, { user: { email: { contains: q } } }] } : {};
  const where: Prisma.OrderWhereInput = { ...search, ...(tab === "payment" ? AWAITING : tab === "all" ? {} : { status: tab }) };

  const [orders, total, counts, awaiting, all, revenue] = await Promise.all([
    db.order.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: { user: { select: { name: true, email: true } }, items: { include: { product: { select: { title: true, slug: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } } } } } }),
    db.order.count({ where }),
    Promise.all(STATUSES.map((s) => db.order.count({ where: { ...search, status: s } }))),
    db.order.count({ where: { ...search, ...AWAITING } }),
    db.order.count({ where: search }),
    db.order.aggregate({ where: { status: { notIn: ["cancelled", "returned"] } }, _sum: { totalAmount: true } }),
  ]);
  const count = (k: Tab) => (k === "all" ? all : k === "payment" ? awaiting : counts[STATUSES.indexOf(k)]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const href = (o: { status?: Tab; page?: number }) => { const p = new URLSearchParams(); const st = o.status ?? tab; if (st !== "all") p.set("status", st); if (q) p.set("q", q); if (o.page && o.page > 1) p.set("page", String(o.page)); const s = p.toString(); return `/admin/orders${s ? `?${s}` : ""}`; };

  const stats = [
    { label: "Total orders", value: String(all), icon: ShoppingBag, tone: "from-srizoni-navy to-srizoni-blue" },
    { label: "New, to confirm", value: String(count("pending")), icon: Clock, tone: "from-amber-600 to-srizoni-orange" },
    { label: "To ship", value: String(count("confirmed") + count("processing")), icon: Truck, tone: "from-indigo-700 to-srizoni-blue" },
    { label: "Revenue", value: formatPrice(Number(revenue._sum.totalAmount ?? 0)), icon: Wallet, tone: "from-srizoni-green to-emerald-700" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">Orders</h1><p className="text-[13px] text-dash-muted">Confirm payments, move orders along and add courier tracking.</p></div>
        <form className="relative w-full sm:w-80" role="search">
          {tab !== "all" ? <input type="hidden" name="status" value={tab} /> : null}
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dash-muted" />
          <input name="q" defaultValue={q} aria-label="Search orders" placeholder="Order no., TrxID, customer name or email" className="h-11 w-full rounded-xl border border-dash-line bg-dash-surface pl-10 pr-4 text-sm outline-none focus:border-dash-accent sm:h-10" />
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-sm ${s.tone}`}>
            <s.icon aria-hidden="true" className="absolute -right-2 -top-2 h-16 w-16 text-white/10" />
            <p className="text-[12px] font-semibold text-white/90">{s.label}</p>
            <p className="mt-1 text-[22px] font-extrabold leading-tight">{s.value}</p>
          </div>
        ))}
      </div>

      <nav aria-label="Filter orders" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Link key={t.key} href={href({ status: t.key })} aria-current={on ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold ring-1 transition-colors ${on ? "bg-srizoni-navy text-white ring-srizoni-navy" : "bg-white text-srizoni-ink ring-black/10 hover:ring-srizoni-navy"}`}>
              {t.label} <span className={`ml-1 rounded-full px-1.5 text-[11px] ${on ? "bg-white/20" : t.key === "payment" && count(t.key) > 0 ? "bg-srizoni-orange text-white" : "bg-srizoni-bg text-dash-muted"}`}>{count(t.key)}</span>
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface px-6 py-14 text-center">
          <PackageCheck aria-hidden="true" className="mx-auto h-10 w-10 text-dash-muted" />
          <p className="mt-2 font-semibold">{q ? "No orders match that search." : tab === "all" ? "No orders yet." : "Nothing here right now."}</p>
          {q || tab !== "all" ? <Link href="/admin/orders" className="mt-2 inline-block text-[13px] font-semibold text-srizoni-navy">Show all orders</Link> : null}
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => {
            const addr = (o.shippingAddress ?? {}) as Address;
            const qty = o.items.reduce((n, i) => n + i.quantity, 0);
            return (
              <li key={o.id} className="overflow-hidden rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs transition-shadow hover:shadow-dash-sm">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-dash-line shadow-dash-xs px-5 py-3">
                  <h2 className="font-mono text-[15px] font-extrabold text-dash-ink">{o.orderNumber}</h2>
                  <StatusPill status={o.status} />
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${PAY[o.paymentStatus] ?? "bg-srizoni-bg"}`}>Payment {o.paymentStatus}</span>
                  <span className="text-[12px] text-dash-muted">{when(o.createdAt)}</span>
                  <span className="ml-auto text-lg font-extrabold">{formatPrice(Number(o.totalAmount))}</span>
                </div>

                <div className="grid gap-4 px-5 py-4 md:grid-cols-[1.4fr_1fr_1fr]">
                  <div className="min-w-0">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-dash-muted">{qty} item{qty === 1 ? "" : "s"}</p>
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-3">
                        {o.items.slice(0, 3).map((i) => (
                          <span key={i.id} className="relative h-12 w-12 overflow-hidden rounded-xl bg-srizoni-bg ring-2 ring-white">{i.product.images[0] ? <Image src={i.product.images[0].imageUrl} alt="" fill unoptimized sizes="48px" className="object-cover" /> : null}</span>
                        ))}
                        {o.items.length > 3 ? <span className="grid h-12 w-12 place-items-center rounded-xl bg-srizoni-bg text-[12px] font-bold ring-2 ring-white">+{o.items.length - 3}</span> : null}
                      </div>
                      <p className="line-clamp-2 min-w-0 text-[13px]">{o.items.map((i) => `${i.product.title}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}</p>
                    </div>
                  </div>
                  <div className="flex min-w-0 gap-3">
                    <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-srizoni-navy/10 text-[13px] font-extrabold text-dash-ink">{initials(o.user.name)}</span>
                    <div className="min-w-0 text-[13px]">
                      <p className="font-semibold">{o.user.name}</p>
                      <p className="truncate text-dash-muted">{o.user.email}</p>
                      {addr.district ? <p className="text-dash-muted">{addr.district}{addr.division ? `, ${addr.division}` : ""}</p> : null}
                    </div>
                  </div>
                  <div className="text-[13px]">
                    <p className="font-semibold">{METHOD[o.paymentMethod] ?? o.paymentMethod}</p>
                    {o.paymentReference ? <p><span className="text-dash-muted">TrxID</span> <b className="font-mono">{o.paymentReference}</b><br /><span className="text-dash-muted">from</span> {o.paymentSender}</p> : o.paymentMethod !== "cod" ? <p className="font-semibold text-srizoni-orange">No TrxID sent yet</p> : <p className="text-dash-muted">Collect on delivery</p>}
                    {o.trackingNumber ? <p className="mt-1"><span className="text-dash-muted">{o.courier ?? "Courier"}</span> <b className="font-mono">{o.trackingNumber}</b></p> : null}
                  </div>
                </div>

                <div className="space-y-3 border-t border-dash-line shadow-dash-xs bg-srizoni-bg/50 px-5 py-3">
                  <OrderActions id={o.id} status={o.status} paymentStatus={o.paymentStatus} courier={o.courier} trackingNumber={o.trackingNumber} estimatedDelivery={o.estimatedDelivery ? o.estimatedDelivery.toISOString() : null} />
                  <details className="group text-[13px]">
                    <summary className="cursor-pointer select-none font-semibold text-srizoni-navy">Order details</summary>
                    <div className="mt-3 grid gap-4 md:grid-cols-[1.4fr_1fr]">
                      <table className="w-full text-left">
                        <thead className="text-[11px] uppercase text-dash-muted"><tr><th className="py-1 font-semibold">Item</th><th className="py-1 text-right font-semibold">Qty</th><th className="py-1 text-right font-semibold">Total</th></tr></thead>
                        <tbody>
                          {o.items.map((i) => <tr key={i.id} className="border-t border-[#e5e5e5]"><td className="py-1.5 pr-2"><Link href={`/product/${i.product.slug}`} target="_blank" className="hover:text-srizoni-navy">{i.product.title}</Link></td><td className="py-1.5 text-right">{i.quantity}</td><td className="py-1.5 text-right">{formatPrice(Number(i.totalPrice))}</td></tr>)}
                          <tr className="border-t border-[#e5e5e5] text-dash-muted"><td className="py-1" colSpan={2}>Delivery</td><td className="py-1 text-right">{Number(o.shippingFee) ? formatPrice(Number(o.shippingFee)) : "Free"}</td></tr>
                          {Number(o.discountAmount) ? <tr className="text-dash-muted"><td className="py-1" colSpan={2}>Discount</td><td className="py-1 text-right">−{formatPrice(Number(o.discountAmount))}</td></tr> : null}
                          <tr className="font-bold"><td className="py-1" colSpan={2}>Total</td><td className="py-1 text-right">{formatPrice(Number(o.totalAmount))}</td></tr>
                        </tbody>
                      </table>
                      <div>
                        <p className="text-[11px] font-semibold uppercase text-dash-muted">Deliver to</p>
                        <p className="mt-1 font-semibold">{addr.fullName}</p>
                        <p>{addr.phone}</p>
                        <p className="text-dash-muted">{[addr.address, addr.district, addr.division].filter(Boolean).join(", ")}</p>
                      </div>
                    </div>
                  </details>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 ? <div className="flex items-center justify-center gap-3 text-[13px]">{page > 1 ? <Link href={href({ page: page - 1 })}>← Previous</Link> : null}<span>Page {page} of {pages}</span>{page < pages ? <Link href={href({ page: page + 1 })}>Next →</Link> : null}</div> : null}
    </div>
  );
}
