import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import AdminCouponForm from "@/components/admin/AdminCouponForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { toBdDay } from "@/lib/coupon-input";

/**
 * Edit a coupon. Saves through PATCH /api/admin/coupons/[id]. Guarded by
 * src/middleware.ts (role ADMIN); the API re-checks it.
 */
export const dynamic = "force-dynamic";

export default async function EditCouponPage({ params }: { params: { id: string } }) {
  if (isDemoMode) {
    return (
      <AdminShell active="coupons" title="Edit coupon">
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">Preview mode: there is no database, so there are no coupons to edit.</p>
        </div>
      </AdminShell>
    );
  }

  const coupon = await prisma.coupon.findUnique({ where: { id: params.id } });
  if (!coupon) notFound();

  return (
    <AdminShell active="coupons" title={`Edit ${coupon.code}`}>
      <section className="portal-panel">
        <AdminCouponForm
          endpoint={`/api/admin/coupons/${coupon.id}`}
          method="PATCH"
          initial={{
            code: coupon.code,
            description: coupon.description ?? "",
            discountType: coupon.discountType,
            value: Number(coupon.value),
            minSubtotal: coupon.minSubtotal === null ? null : Number(coupon.minSubtotal),
            maxDiscount: coupon.maxDiscount === null ? null : Number(coupon.maxDiscount),
            startsOn: coupon.startsAt ? toBdDay(coupon.startsAt) : "",
            endsOn: coupon.endsAt ? toBdDay(coupon.endsAt) : "",
            usageLimit: coupon.usageLimit,
            isActive: coupon.isActive,
            usedCount: coupon.usedCount,
          }}
        />
      </section>
    </AdminShell>
  );
}
