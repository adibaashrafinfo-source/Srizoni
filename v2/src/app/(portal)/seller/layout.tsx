import PortalNav from "@/components/portal/PortalNav";
import { requireSeller } from "@/lib/guard";

const LINKS: [string, string][] = [["/seller","Overview"],["/seller/analytics","Analytics"],["/seller/products","Products"],["/seller/products/new","Add product"],["/seller/orders","Orders"],["/seller/payouts","Payouts"]];

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const { seller } = await requireSeller();
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <PortalNav title={seller.shopName} links={LINKS} active="" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
