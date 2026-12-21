import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Its own route group, so none of the shop's header, menu, trust bar or footer is drawn around the dashboard.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [sellers, payments, messages] = await Promise.all([
    db.seller.count({ where: { status: "pending" } }),
    db.order.count({ where: { paymentStatus: "pending", paymentMethod: { in: ["bkash", "nagad"] }, status: { not: "cancelled" } } }),
    db.contactMessage.count({ where: { handledAt: null } }),
  ]);
  return <AdminShell user={{ name: user.name ?? "Admin", email: user.email ?? "" }} counts={{ sellers, payments, messages }}>{children}</AdminShell>;
}
