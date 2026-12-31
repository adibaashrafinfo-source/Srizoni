import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Its own route group, so none of the shop's header, menu, trust bar or footer is drawn around the dashboard.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [sellers, payments, messages, returns, parcels] = await Promise.all([
    db.seller.count({ where: { status: "pending" } }),
    db.order.count({ where: { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } } }),
    db.contactMessage.count({ where: { handledAt: null } }),
    db.returnRequest.count({ where: { status: { in: ["escalated", "received"] } } }), // disputes to decide and refunds to pay
    db.shipment.count({ where: { status: { in: ["to_hub", "at_hub"] }, order: { status: { notIn: ["cancelled", "returned"] } } } }),
  ]);
  return <DashboardShell variant="admin" user={{ name: user.name ?? "Admin", email: user.email ?? "" }} counts={{ sellers, payments, messages, returns, parcels }}>{children}</DashboardShell>;
}
