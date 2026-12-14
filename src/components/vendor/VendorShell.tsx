import type { ReactNode } from "react";
import PortalShell, { type PortalNavGroup } from "@/components/portal/PortalShell";

/** Vendor portal nav — layout-spec.md section 7. */
const GROUPS = [
  { label: "Store", items: [{ key: "overview", label: "Overview", href: "/vendor/dashboard", icon: "dashboard" }] },
  {
    label: "Sell",
    items: [
      { key: "products", label: "Products", href: "/vendor/products", icon: "box" },
      { key: "orders", label: "Orders", href: "/vendor/orders", icon: "receipt" },
    ],
  },
  {
    label: "Money",
    items: [{ key: "payouts", label: "Payouts", href: "/vendor/payouts", icon: "wallet" }],
  },
  { label: "Account", items: [{ key: "settings", label: "Store settings", href: "/vendor/settings", icon: "sliders" }] },
] as const satisfies readonly PortalNavGroup[];

export type VendorNavKey = (typeof GROUPS)[number]["items"][number]["key"];

export default function VendorShell({
  storeName,
  active,
  title,
  actions,
  children,
}: {
  storeName: string;
  active: VendorNavKey;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PortalShell eyebrow="Vendor portal" heading={storeName} groups={GROUPS as unknown as PortalNavGroup[]} active={active} title={title} actions={actions}>
      {children}
    </PortalShell>
  );
}
