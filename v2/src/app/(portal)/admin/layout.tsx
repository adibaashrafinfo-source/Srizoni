import PortalNav from "@/components/portal/PortalNav";
import { requireAdmin } from "@/lib/guard";

const LINKS: [string, string][] = [["/admin", "Overview"], ["/admin/sellers", "Sellers"], ["/admin/orders", "Orders"], ["/admin/payouts", "Payouts"], ["/admin/products", "Products"], ["/admin/messages", "Messages"], ["/admin/promos", "Promo codes"], ["/admin/deals", "Flash deals"], ["/admin/categories", "Categories"], ["/admin/users", "Users"], ["/admin/site", "Storefront content"]];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <PortalNav title="Admin" links={LINKS} active="" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
