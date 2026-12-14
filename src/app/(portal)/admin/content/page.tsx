import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import SiteContentEditor from "@/components/admin/SiteContentEditor";
import { loadSiteContent } from "@/lib/site";
import { isDemoMode } from "@/lib/demo";

/**
 * Storefront content editor: header promo bar, footer columns, trust row,
 * social and app links, tagline and copyright. Everything the storefront shows
 * as copy comes from here, so nothing needs a code change to update.
 *
 * Guarded by src/middleware.ts (role ADMIN); PUT /api/admin/site re-checks it.
 */
export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const content = await loadSiteContent({ includeInactive: true });

  return (
    <AdminShell active="content" title="Storefront content">
      {isDemoMode && (
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">
            Preview mode: there is no database, so changes cannot be saved. The defaults are shown.
          </p>
        </div>
      )}
      <p className="muted-note">
        Payment numbers and the free-delivery amount are in <Link href="/admin/settings">Settings</Link>.
      </p>
      <SiteContentEditor initial={content} readOnly={isDemoMode} />
    </AdminShell>
  );
}
