import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
// Private pages: kept out of search results.
export const metadata: import("next").Metadata = { robots: { index: false, follow: false } };

// Its own route group: a signed-in shopper's dashboard has no shop header, trust bar or footer around it.
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [orders, returns] = await Promise.all([
    db.order.count({ where: { userId: user.id, status: { in: ["pending", "confirmed", "processing", "shipped"] } } }),
    db.returnRequest.count({ where: { userId: user.id, status: { in: ["approved", "rejected", "received"] } } }), // waiting on the shopper, or just decided
  ]);
  return <DashboardShell variant="customer" user={{ name: user.name ?? "My account", email: user.email ?? "" }} counts={{ orders, returns }}>{children}</DashboardShell>;
}
