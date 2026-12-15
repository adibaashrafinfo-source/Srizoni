import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import CouponActiveToggle from "@/components/admin/CouponActiveToggle";
import { Pager, SortHeader, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import StatusPill from "@/components/portal/StatusPill";
import { isDemoMode } from "@/lib/demo";
import { demoAdminCoupons } from "@/lib/demo-portal";
import { formatTaka, toMinor } from "@/lib/money";
import { COUPON_STATE_LABELS, couponState, toBdDay } from "@/lib/coupon-input";

/**
 * Admin coupons (UI-11): every coupon with what it gives, when it runs, how
 * often it has been used, and an on/off switch. Guarded by src/middleware.ts
 * (role ADMIN); the API routes re-check it.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/coupons";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "code", "usedCount"] as const;

export default async function AdminCouponsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (isDemoMode) {
    return (
      <AdminShell active="coupons" title="Coupons">
        <section className="portal-panel">
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Code</th>
                  <th scope="col" className="data-table__th">Discount</th>
                  <th scope="col" className="data-table__th is-numeric">Minimum spend</th>
                  <th scope="col" className="data-table__th">Runs</th>
                  <th scope="col" className="data-table__th is-numeric">Used</th>
                  <th scope="col" className="data-table__th">Status</th>
                </tr>
              </thead>
              <tbody>
                {demoAdminCoupons.map((c) => (
                  <tr key={c.code}>
                    <td><code className="order-ref">{c.code}</code></td>
                    <td>{c.discount}</td>
                    <td className="is-numeric">{formatTaka(c.minSpendMinor)}</td>
                    <td>{c.runs}</td>
                    <td className="is-numeric">{c.uses} / {c.limit}</td>
                    <td><StatusPill status={c.state === "ACTIVE" ? "APPROVED" : c.state === "SCHEDULED" ? "PENDING" : "REJECTED"} label={c.state.charAt(0) + c.state.slice(1).toLowerCase()} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </AdminShell>
    );
  }

  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });
  const [total, coupons] = await Promise.all([
    prisma.coupon.count(),
    prisma.coupon.findMany({
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const header = { basePath: BASE_PATH, sort, dir };
  const now = new Date();

  return (
    <AdminShell
      active="coupons"
      title="Coupons"
      actions={
        <Link className="btn btn--primary" href="/admin/coupons/new">
          New coupon
        </Link>
      }
    >
      <section className="portal-panel">
        {total === 0 ? (
          <p className="portal-panel__empty">No coupons yet. Create one to give shoppers a discount code.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Code" column="code" {...header} />
                    <th scope="col" className="data-table__th">Discount</th>
                    <th scope="col" className="data-table__th">Runs</th>
                    <SortHeader label="Used" column="usedCount" numeric {...header} />
                    <th scope="col" className="data-table__th">Status</th>
                    <th scope="col" className="data-table__th">Switch</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => {
                    const state = couponState(c, now);
                    const discount =
                      c.discountType === "PERCENT" ? `${Number(c.value)}% off` : `${formatTaka(toMinor(c.value))} off`;
                    return (
                      <tr key={c.id}>
                        <td>
                          <Link className="data-table__link" href={`/admin/coupons/${c.id}`}>
                            <code className="order-ref">{c.code}</code>
                          </Link>
                          {c.description ? <span className="muted-inline"> · {c.description}</span> : null}
                        </td>
                        <td>
                          {discount}
                          {c.minSubtotal !== null ? <span className="muted-inline"> · min {formatTaka(toMinor(c.minSubtotal))}</span> : null}
                          {c.maxDiscount !== null ? <span className="muted-inline"> · up to {formatTaka(toMinor(c.maxDiscount))}</span> : null}
                        </td>
                        <td>
                          {c.startsAt || c.endsAt
                            ? `${c.startsAt ? toBdDay(c.startsAt) : "…"} to ${c.endsAt ? toBdDay(c.endsAt) : "…"}`
                            : "Always"}
                        </td>
                        <td className="is-numeric">
                          {c.usedCount}
                          {c.usageLimit !== null ? ` / ${c.usageLimit}` : ""}
                        </td>
                        <td>
                          <span className={state === "ACTIVE" ? "status-pill is-live" : state === "SCHEDULED" ? "status-pill is-warn" : "status-pill"}>
                            {COUPON_STATE_LABELS[state]}
                          </span>
                        </td>
                        <td>
                          <CouponActiveToggle couponId={c.id} isActive={c.isActive} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} />
          </>
        )}
      </section>
    </AdminShell>
  );
}
