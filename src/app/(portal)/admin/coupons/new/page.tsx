import AdminShell from "@/components/admin/AdminShell";
import AdminCouponForm from "@/components/admin/AdminCouponForm";
import { isDemoMode } from "@/lib/demo";

/** New coupon. Guarded by src/middleware.ts (role ADMIN); POST /api/admin/coupons re-checks it. */
export const dynamic = "force-dynamic";

export default function NewCouponPage() {
  return (
    <AdminShell active="coupons" title="New coupon">
      {isDemoMode && (
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">Preview mode: there is no database, so coupons cannot be saved. The form shows the options.</p>
        </div>
      )}
      <section className="portal-panel">
        <AdminCouponForm endpoint="/api/admin/coupons" method="POST" />
      </section>
    </AdminShell>
  );
}
