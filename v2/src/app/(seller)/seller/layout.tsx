import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, seller } = await requireSeller();
  const [toShip, returns, parcels] = await Promise.all([
    db.orderItem.count({ where: { sellerId: seller.id, order: { status: { in: ["pending", "confirmed", "processing"] } } } }),
    db.returnRequest.count({ where: { sellerId: seller.id, status: { in: ["requested", "shipped_back"] } } }), // waiting for the seller's decision or to confirm arrival
    db.shipment.count({ where: { sellerId: seller.id, status: "pending", order: { status: { notIn: ["cancelled", "returned"] } } } }),
  ]);
  return <DashboardShell variant="seller" shopName={seller.shopName} user={{ name: user.name ?? seller.shopName, email: user.email ?? "" }} counts={{ toShip, returns, parcels }}>{children}</DashboardShell>;
}
