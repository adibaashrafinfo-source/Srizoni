import CouponsList from "@/components/portal/CouponsList";

export const metadata = { title: "Coupons & offers" };

export default function CouponsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-[24px] font-extrabold text-srizoni-ink">Coupons &amp; offers</h1>
      <CouponsList />
    </div>
  );
}
