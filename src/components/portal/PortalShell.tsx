import type { ReactNode } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isDemoMode } from "@/lib/demo";
import PortalFrame, { type FrameNavGroup } from "@/components/portal/PortalFrame";

/**
 * The shared frame of the vendor portal (layout-spec.md section 7) and the admin panel
 * (section 8): sidebar navigation, top bar, account menu, then the page. The pages keep
 * calling AdminShell / VendorShell, which only supply the navigation.
 *
 * Deliberately not a route-group layout: it needs each page's title and actions, and
 * /vendor/apply (public signup) lives in the storefront group.
 */

export type PortalNavGroup = FrameNavGroup;

export default async function PortalShell({
  eyebrow,
  heading,
  groups,
  active,
  title,
  actions,
  children,
}: {
  eyebrow: string;
  heading: string;
  groups: PortalNavGroup[];
  active: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  // Who is signed in, for the account menu. A failed read only blanks the name.
  const session = isDemoMode ? null : await getServerSession(authOptions).catch(() => null);
  const u = session?.user as { name?: string | null; email?: string | null } | undefined;
  const user = u ? { name: u.name ?? "", email: u.email ?? "" } : null;

  return (
    <PortalFrame eyebrow={eyebrow} heading={heading} groups={groups} active={active} title={title} actions={actions} user={user} preview={isDemoMode}>
      {children}
    </PortalFrame>
  );
}
