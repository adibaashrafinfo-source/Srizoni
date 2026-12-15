import type { ReactNode } from "react";
import PortalShell, { type PortalNavGroup } from "@/components/portal/PortalShell";

/**
 * Admin panel nav — layout-spec.md section 8, grouped the way an operator works: look at the
 * numbers, run the catalogue, handle sales and money, then configure. An entry marked
 * `upcoming` is shown as "soon" rather than as a link that 404s; none are left at the moment.
 */
const GROUPS = [
  { label: "Overview", items: [{ key: "dashboard", label: "Dashboard", href: "/admin/dashboard", icon: "dashboard" }] },
  {
    label: "Catalogue",
    items: [
      { key: "products", label: "Products", href: "/admin/products", icon: "box" },
      { key: "content", label: "Content", href: "/admin/content", icon: "file" },
      { key: "coupons", label: "Coupons", href: "/admin/coupons", icon: "tag" },
      { key: "reviews", label: "Reviews", href: "/admin/reviews", icon: "star" },
    ],
  },
  {
    label: "Sales",
    items: [
      { key: "orders", label: "Orders", href: "/admin/orders", icon: "receipt" },
      { key: "vendors", label: "Vendors", href: "/admin/vendors", icon: "store" },
      { key: "payouts", label: "Payouts", href: "/admin/payouts", icon: "wallet" },
      { key: "messages", label: "Messages", href: "/admin/messages", icon: "mail" },
    ],
  },
  {
    label: "Insights",
    items: [{ key: "reports", label: "Reports", href: "/admin/reports", icon: "chart" }],
  },
  { label: "System", items: [{ key: "settings", label: "Settings", href: "/admin/settings", icon: "sliders" }] },
] as const satisfies readonly PortalNavGroup[];

type NavItem = (typeof GROUPS)[number]["items"][number];

export type AdminNavKey = NavItem["key"];

export default function AdminShell({
  active,
  title,
  actions,
  children,
}: {
  active: AdminNavKey;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PortalShell eyebrow="Admin panel" heading="Srizoni.com" groups={GROUPS as unknown as PortalNavGroup[]} active={active} title={title} actions={actions}>
      {children}
    </PortalShell>
  );
}
