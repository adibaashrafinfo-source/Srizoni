import { Stat } from "@/components/portal/PortalNav";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Admin" };

export default async function AdminHome() {
  const [users, sellersPending, sellersApproved, products, orders, revenue, awaitingPayment] = await Promise.all([
    db.user.count(), db.seller.count({ where: { status: "pending" } }), db.seller.count({ where: { status: "approved" } }), db.product.count(), db.order.count(),
    db.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "paid" } }),
    db.order.count({ where: { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Admin overview</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Customers & users" value={users} />
        <Stat label="Sellers awaiting approval" value={sellersPending} tone="orange" />
        <Stat label="Approved sellers" value={sellersApproved} tone="green" />
        <Stat label="Products" value={products} />
        <Stat label="Orders" value={orders} />
        <Stat label="Paid revenue" value={formatPrice(Number(revenue._sum.totalAmount ?? 0))} tone="green" />
        <Stat label="bKash/Nagad payments to verify" value={awaitingPayment} tone="orange" />
      </div>
    </div>
  );
}
