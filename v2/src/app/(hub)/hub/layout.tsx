import DashboardShell from "@/components/dashboard/DashboardShell";
import { requireHub } from "@/lib/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function HubLayout({ children }: { children: React.ReactNode }) {
  const { user, hub } = await requireHub();
  const open = { status: { notIn: ["cancelled" as const, "returned" as const] } };
  const [incoming, parcels] = await Promise.all([
    db.shipment.count({ where: { hubId: hub.id, status: "to_hub", order: open } }),
    db.shipment.count({ where: { hubId: hub.id, status: "at_hub", order: open } }),
  ]);
  return <DashboardShell variant="hub" shopName={hub.name} user={{ name: user.name ?? "Hub staff", email: user.email ?? "" }} counts={{ incoming, parcels }}>{children}</DashboardShell>;
}
