import Link from "next/link";
import { PackagePlus, PackageSearch, TrendingUp, Truck } from "lucide-react";
import { Stat } from "@/components/portal/PortalNav";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Seller dashboard" };
const TO_SHIP = ["pending", "confirmed", "processing"];

export default async function SellerHome() {
  const { seller } = await requireSeller();
  const [products, items, lowStock] = await Promise.all([
    db.product.count({ where: { sellerId: seller.id } }),
    db.orderItem.findMany({ where: { sellerId: seller.id, order: { status: { notIn: ["cancelled", "returned"] } } }, select: { totalPrice: true, commissionRate: true, order: { select: { status: true, orderNumber: true } } } }),
    db.product.findMany({ where: { sellerId: seller.id, isActive: true, stockQuantity: { lte: 5 } }, orderBy: { stockQuantity: "asc" }, take: 5, select: { id: true, title: true, stockQuantity: true } }),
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
      <section className="rounded-2xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue p-6 text-white">
        <h1 className="text-[22px] font-extrabold">{seller.shopName}</h1>
        <p className="mt-1 text-[13px] text-white/80">Your rate: {Number(seller.commissionRate)}% commission · earnings are paid out by the admin in batches once orders are delivered.</p>
      </section>
      {toShip > 0 || lowStock.length > 0 ? (
        <section aria-label="Needs attention" className="grid gap-3 sm:grid-cols-2">
          {toShip > 0 ? <Link href="/seller/orders" className="flex items-center gap-3 rounded-xl border border-srizoni-orange/40 bg-srizoni-orange/[0.03] p-4 text-srizoni-ink hover:shadow-md"><Truck className="shrink-0 text-srizoni-orange" /><span className="text-[13px]"><b className="text-[18px] text-srizoni-orange">{toShip}</b> {toShip === 1 ? "order" : "orders"} waiting to be packed and shipped</span></Link> : null}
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
        <Stat label="Products" value={products} />
        <Stat label="Items sold" value={items.length} />
        <Stat label="Gross sales" value={formatPrice(gross)} tone="orange" />
        <Stat label="Earned after commission (delivered)" value={formatPrice(payable)} tone="green" />
      </div>
      <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-white p-5 text-srizoni-ink hover:shadow-md"><Icon className="shrink-0 text-srizoni-blue" /><span className="text-[14px] font-semibold">{label}</span></Link>
        ))}
      </section>
      <p className="text-[12px] text-srizoni-muted">Commission to Srizoni on current sales: {formatPrice(commission)}.</p>
    </div>
  );
}
