import Link from "next/link";
import { Banknote, Boxes, PackagePlus, PackageSearch, ShoppingBag, TrendingUp, Truck, Undo2, Wallet } from "lucide-react";
import { Stat } from "@/components/portal/Stat";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Seller dashboard" };
const TO_SHIP = ["pending", "confirmed", "processing"];

export default async function SellerHome() {
  const { seller } = await requireSeller();
  const [products, items, lowStock, returnsWaiting] = await Promise.all([
    db.product.count({ where: { sellerId: seller.id } }),
    db.orderItem.findMany({ where: { sellerId: seller.id, order: { status: { notIn: ["cancelled", "returned"] } } }, select: { totalPrice: true, commissionRate: true, order: { select: { status: true, orderNumber: true } } } }),
    db.product.findMany({ where: { sellerId: seller.id, isActive: true, stockQuantity: { lte: 5 } }, orderBy: { stockQuantity: "asc" }, take: 5, select: { id: true, title: true, stockQuantity: true } }),
    db.returnRequest.count({ where: { sellerId: seller.id, status: { in: ["requested", "shipped_back"] } } }),
  ]);
  const gross = items.reduce((n, i) => n + Number(i.totalPrice), 0);
  const commission = items.reduce((n, i) => n + (Number(i.totalPrice) * Number(i.commissionRate)) / 100, 0);
  const delivered = items.filter((i) => i.order.status === "delivered");
  const payable = delivered.reduce((n, i) => n + Number(i.totalPrice) * (1 - Number(i.commissionRate) / 100), 0);
  const toShip = new Set(items.filter((i) => TO_SHIP.includes(i.order.status)).map((i) => i.order.orderNumber)).size;
  const actions = [
    { href: "/seller/products/new", label: "Add a product", icon: PackagePlus },
    { href: "/seller/orders", label: "Manage orders", icon: Truck },
    { href: "/seller/products", label: "Edit products & stock", icon: PackageSearch },
    { href: "/seller/analytics", label: "See sales analytics", icon: TrendingUp },
  ];
  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue p-6 text-white shadow-lg md:p-8">
        <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-12 -top-16 h-64 w-64 text-white/10"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
        <p className="relative text-[12px] font-bold uppercase tracking-[0.18em] text-srizoni-gold">Seller centre</p>
        <h1 className="relative mt-1 text-[26px] font-extrabold leading-tight md:text-[32px]">{seller.shopName}</h1>
        <p className="relative mt-1 max-w-xl text-[13px] text-white/85 md:text-[14px]">Your rate: {Number(seller.commissionRate)}% commission. Earnings are paid out by Srizoni in batches once orders are delivered.</p>
      </section>
      {toShip > 0 || lowStock.length > 0 || returnsWaiting > 0 ? (
        <section aria-label="Needs attention" className="grid gap-3 sm:grid-cols-2">
          {toShip > 0 ? <Link href="/seller/orders" className="flex items-center gap-3 rounded-xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-srizoni-ink hover:shadow-md"><Truck className="shrink-0 text-srizoni-orange" /><span className="text-[13px]"><b className="text-[18px] text-srizoni-orange">{toShip}</b> {toShip === 1 ? "order" : "orders"} waiting to be packed and shipped</span></Link> : null}
          {returnsWaiting > 0 ? <Link href="/seller/returns" className="flex items-center gap-3 rounded-xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-srizoni-ink hover:shadow-md"><Undo2 className="shrink-0 text-srizoni-orange" /><span className="text-[13px]"><b className="text-[18px] text-srizoni-orange">{returnsWaiting}</b> {returnsWaiting === 1 ? "return needs" : "returns need"} your reply</span></Link> : null}
          {lowStock.length > 0 ? (
            <div className="rounded-xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-[13px]">
              <b className="text-srizoni-ink">Low stock</b>
              <ul className="mt-1 space-y-0.5">{lowStock.map((p) => <li key={p.id} className="flex justify-between gap-3"><span className="truncate">{p.title}</span><b className={Number(p.stockQuantity) === 0 ? "text-[#c0262d]" : "text-srizoni-orange"}>{Number(p.stockQuantity) === 0 ? "Out of stock" : `${p.stockQuantity} left`}</b></li>)}</ul>
              <Link href="/seller/products" className="mt-2 inline-block font-semibold">Update stock</Link>
            </div>
          ) : null}
        </section>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Products" value={products} icon={Boxes} />
        <Stat label="Items sold" value={items.length} icon={ShoppingBag} />
        <Stat label="Gross sales" value={formatPrice(gross)} tone="orange" icon={Banknote} />
        <Stat label="Earned after commission (delivered)" value={formatPrice(payable)} tone="green" icon={Wallet} />
      </div>
      <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-white p-5 text-srizoni-ink shadow-sm ring-1 ring-black/5 hover:shadow-md"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-srizoni-navy/10 text-srizoni-navy"><Icon size={20} aria-hidden="true" /></span><span className="text-[14px] font-semibold">{label}</span></Link>
        ))}
      </section>
      <p className="text-[12px] text-srizoni-muted">Commission to Srizoni on current sales: {formatPrice(commission)}.</p>
    </div>
  );
}
