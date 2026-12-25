import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { Banknote, ExternalLink, PackagePlus, PackageX, ShoppingBag, Star, Truck, Undo2, Wallet, Boxes } from "lucide-react";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { ago, daily, windows } from "@/lib/series";
import Period, { readDays } from "@/components/dash/Period";
import Kpi, { change } from "@/components/dash/Kpi";
import AreaChart from "@/components/dash/AreaChart";
import Tasks from "@/components/dash/Tasks";
import StatusPill from "@/components/portal/StatusPill";
import { btn, card } from "@/components/dash/ui";

export const metadata = { title: "Seller dashboard" };
export const dynamic = "force-dynamic"; // the period and "x hours ago" are for now
const TO_SHIP = ["pending", "confirmed", "processing"];
const OUT = ["cancelled", "returned"];

export default async function SellerHome({ searchParams }: { searchParams: { days?: string } }) {
  const { seller } = await requireSeller();
  const days = readDays(searchParams.days);
  const { prevStart } = windows(days);
  // Every query is limited to this shop.
  const [products, items, lowStock, outOfStock, returnsWaiting, topProducts] = await Promise.all([
    db.product.count({ where: { sellerId: seller.id } }),
    db.orderItem.findMany({ where: { sellerId: seller.id }, orderBy: { id: "desc" }, select: { id: true, quantity: true, totalPrice: true, commissionRate: true, payoutId: true, product: { select: { title: true } }, order: { select: { status: true, orderNumber: true, createdAt: true } } } }),
    db.product.findMany({ where: { sellerId: seller.id, isActive: true, stockQuantity: { lte: 5 } }, orderBy: { stockQuantity: "asc" }, take: 5, select: { id: true, title: true, stockQuantity: true } }),
    db.product.count({ where: { sellerId: seller.id, isActive: true, stockQuantity: 0 } }),
    db.returnRequest.count({ where: { sellerId: seller.id, status: { in: ["requested", "shipped_back"] } } }),
    db.product.findMany({ where: { sellerId: seller.id }, orderBy: { soldCount: "desc" }, take: 5, select: { id: true, title: true, soldCount: true, stockQuantity: true, price: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
  ]);
  const live = items.filter((i) => !OUT.includes(i.order.status));
  const recentLive = live.filter((i) => i.order.createdAt >= prevStart);
  const sales = daily(recentLive, (i) => i.order.createdAt, (i) => Number(i.totalPrice), days);
  const units = daily(recentLive, (i) => i.order.createdAt, (i) => i.quantity, days);
  const ordersIn = (from: Date, to?: Date) => new Set(recentLive.filter((i) => i.order.createdAt >= from && (!to || i.order.createdAt < to)).map((i) => i.order.orderNumber)).size;
  const { start } = windows(days);
  const orderCount = ordersIn(start), prevOrders = ordersIn(prevStart, start);
  const net = (i: (typeof items)[number]) => Number(i.totalPrice) * (1 - Number(i.commissionRate) / 100);
  const toPayout = live.filter((i) => i.order.status === "delivered" && !i.payoutId).reduce((n, i) => n + net(i), 0);
  const toShip = new Set(live.filter((i) => TO_SHIP.includes(i.order.status)).map((i) => i.order.orderNumber)).size;
  const recentOrders = Array.from(new Map(items.map((i) => [i.order.orderNumber, i])).values()).slice(0, 6);
  const compare = `vs previous ${days} days`;
  const rating = seller.rating ? Number(seller.rating) : null;
  const initials = seller.shopName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="space-y-5">
      <section className={`${card} flex flex-wrap items-center gap-4 p-5`}>
        <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-dash-accent text-[18px] font-extrabold text-dash-on-fill">{initials}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-dash-muted">Seller Centre</p>
          <h1 className="truncate text-[24px] font-extrabold leading-tight tracking-tight md:text-[26px]">{seller.shopName}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-dash-muted">
            {rating ? <span className="inline-flex items-center gap-1 font-semibold text-dash-ink"><Star size={14} aria-hidden="true" className="fill-srizoni-gold text-dash-warning" />{rating.toFixed(1)}<span className="sr-only"> out of 5</span></span> : null}
            <span>{products} products</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-dash-success-soft px-2 py-0.5 text-[12px] font-bold text-dash-success">Approved</span>
            <span>{Number(seller.commissionRate)}% commission</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/search?seller=${seller.shopSlug}`} target="_blank" className={btn("secondary", "sm")}><ExternalLink size={15} aria-hidden="true" />View shop</Link>
          <Link href="/seller/products/new" className={btn("primary", "sm")}><PackagePlus size={15} aria-hidden="true" />Add product</Link>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[18px] font-bold">Your sales</h2><Period days={days} base="/seller" /></div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Sales" icon={Banknote} value={formatPrice(sales.sum)} delta={change(sales.sum, sales.prevSum)} isNew={sales.sum > 0} compare={compare} spark={sales.cur} />
        <Kpi label="Orders" icon={ShoppingBag} value={String(orderCount)} delta={change(orderCount, prevOrders)} isNew={orderCount > 0} compare={compare} />
        <Kpi label="Items sold" icon={Boxes} value={String(units.sum)} delta={change(units.sum, units.prevSum)} isNew={units.sum > 0} compare={compare} spark={units.cur} />
        <div className={`${card} flex flex-col justify-between p-4`}>
          <div className="flex items-center gap-2 text-[13px] font-medium text-dash-muted"><Wallet size={15} aria-hidden="true" />Waiting to be paid out</div>
          <div className="mt-1 truncate text-[24px] font-extrabold leading-tight tracking-tight">{formatPrice(toPayout)}</div>
          <Link href="/seller/payouts" className="tap mt-2 text-[12px] font-semibold text-dash-accent">Delivered, after commission · Payouts</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section className={`${card} p-5`}>
          <h2 className="text-[16px] font-bold">Sales, last {days} days</h2>
          <p className="mb-3 text-[13px] text-dash-muted">Dashed line: the {days} days before. Cancelled and returned orders left out.</p>
          <AreaChart points={sales.labels.map((label, i) => ({ label, value: sales.cur[i] }))} previous={sales.prev} summary={`Your sales over the last ${days} days: ${formatPrice(sales.sum)}, against ${formatPrice(sales.prevSum)} before.`} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="text-[16px] font-bold">To do</h2>
          <p className="mb-3 text-[13px] text-dash-muted">Ship fast to keep your rating up.</p>
          <Tasks empty="Nothing waiting. Nice work." tasks={[
            { n: toShip, label: `order${toShip === 1 ? "" : "s"} to pack and ship`, href: "/seller/orders", cta: "Ship", icon: Truck },
            { n: returnsWaiting, label: `return${returnsWaiting === 1 ? " needs" : "s need"} your reply`, href: "/seller/returns", cta: "Reply", icon: Undo2, tone: "danger" },
            { n: outOfStock, label: `product${outOfStock === 1 ? " is" : "s are"} out of stock`, href: "/seller/products", cta: "Restock", icon: PackageX, tone: "danger" },
          ]} />
          {lowStock.length ? (
            <div className="mt-4">
              <p className="mb-1.5 text-[13px] font-semibold">Low stock</p>
              <ul className="space-y-1 text-[13px]">{lowStock.map((p) => <li key={p.id} className="flex justify-between gap-3"><span className="truncate">{p.title}</span><b className={p.stockQuantity === 0 ? "text-dash-danger" : "text-dash-warning"}>{p.stockQuantity === 0 ? "Out of stock" : `${p.stockQuantity} left`}</b></li>)}</ul>
            </div>
          ) : null}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <section className={card}>
          <div className="flex items-center justify-between px-5 pb-2 pt-4"><h2 className="text-[16px] font-bold">Recent orders</h2><Link href="/seller/orders" className="tap text-[13px] font-semibold text-dash-accent">All orders</Link></div>
          {recentOrders.length === 0 ? <p className="px-5 pb-6 text-[13px] text-dash-muted">No orders yet. Share your shop link to get the first one.</p> : (
            <ul>{recentOrders.map((i) => (
              <li key={i.order.orderNumber} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-dash-line px-5 py-3 text-[13px]">
                <div className="min-w-0 flex-1"><b>{i.order.orderNumber}</b><div className="truncate text-[12px] text-dash-muted">{i.product.title} × {i.quantity} · {ago(i.order.createdAt)}</div></div>
                <StatusPill status={i.order.status} />
                <b className="w-20 text-right">{formatPrice(Number(i.totalPrice))}</b>
              </li>
            ))}</ul>
          )}
        </section>
        <section className={`${card} p-5`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[16px] font-bold">Top products</h2><Link href="/seller/products" className="tap text-[13px] font-semibold text-dash-accent">All products</Link></div>
          <ul className="space-y-2.5">{topProducts.map((p) => (
            <li key={p.id} className="flex items-center gap-3 text-[13px]">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-dash-subtle">{p.images[0] ? <ProductImage src={p.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.title}</span><span className="text-[12px] text-dash-muted">{p.soldCount.toLocaleString("en-IN")} sold · {p.stockQuantity} in stock</span></span>
              <b>{formatPrice(Number(p.price))}</b>
            </li>
          ))}</ul>
        </section>
      </div>
    </div>
  );
}
