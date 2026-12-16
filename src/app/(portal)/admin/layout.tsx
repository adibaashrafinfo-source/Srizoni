import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { isDemoMode } from "@/lib/demo";

/**
 * Second lock on every /admin page. src/middleware.ts is the first one, but a middleware that is
 * skipped (a framework bug, a misconfigured proxy) must never leave the admin pages open, so the
 * role is checked again here on the server before anything below is rendered.
 * Preview mode has no accounts and shows sample data only (see src/middleware.ts).
 */
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isDemoMode) {
    const { admin, reason } = await requireAdmin();
    if (!admin) redirect(reason === "UNAUTHENTICATED" ? "/login?callbackUrl=/admin" : "/");
  }
  return <>{children}</>;
}
