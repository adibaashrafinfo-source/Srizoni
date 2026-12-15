import { Stat } from "@/components/portal/PortalNav";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Seller dashboard" };

export default async function SellerHome() {
  const { seller } = await requireSeller();
  const [products, items] = await Promise.all([db.product.count({ where: { sellerId: seller.id } }), db.orderItem.findMany({ where: { sellerId: seller.id, order: { status: { notIn: ["cancelled", "returned"] } } }, select: { totalPrice: true, commissionRate: true, order: { select: { status: true } } } })]);
  const gross = items.reduce((n, i) => n + Number(i.totalPrice), 0);
  const commission = items.reduce((n, i) => n + (Number(i.totalPrice) * Number(i.commissionRate)) / 100, 0);
  const delivered = items.filter((i) => i.order.status === "delivered");
  const payable = delivered.reduce((n, i) => n + Number(i.totalPrice) * (1 - Number(i.commissionRate) / 100), 0);
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Seller dashboard</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Products" value={products} />
        <Stat label="Items sold" value={items.length} />
        <Stat label="Gross sales" value={formatPrice(gross)} tone="orange" />
        <Stat label="Earned after commission (delivered)" value={formatPrice(payable)} tone="green" />
      </div>
      <p className="text-[12px] text-srizoni-muted">Commission to Srizoni on current sales: {formatPrice(commission)} · your rate: {Number(seller.commissionRate)}%. Earnings are paid out by the admin in batches once orders are delivered.</p>
    </div>
  );
}
