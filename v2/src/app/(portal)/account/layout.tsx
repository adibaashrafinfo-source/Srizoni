import PortalNav from "@/components/portal/PortalNav";
import { requireUser } from "@/lib/guard";

const LINKS: [string, string][] = [["/account", "Overview"], ["/account/orders", "Your orders"], ["/account/addresses", "Saved addresses"], ["/wishlist", "Wishlist"], ["/account/profile", "Profile & password"], ["/privacy", "Privacy policy"]];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <PortalNav title="My account" links={LINKS} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
