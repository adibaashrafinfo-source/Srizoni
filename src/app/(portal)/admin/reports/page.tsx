import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import SalesChart from "@/components/admin/SalesChart";
import MetricCard from "@/components/vendor/MetricCard";
import { isDemoMode } from "@/lib/demo";
import { demoReport, demoSales } from "@/lib/demo-portal";
import StatusPill from "@/components/portal/StatusPill";
import { formatTaka, formatTakaGrouped } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/order-status";
import { loadReport } from "@/lib/reports";
import { REPORT_RANGES, parseRangeKey, resolveRange } from "@/lib/report-range";

/**
 * Admin reports (UI-13): sales, orders and who earns what over a chosen period.
 * "Sales" means orders that are not cancelled, the same rule as the dashboard's
 * GMV (see src/lib/reports.ts). Days are Bangladesh days. Guarded by
 * src/middleware.ts (role ADMIN); the CSV route re-checks it.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/reports";
const STATUS_ORDER = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (isDemoMode) {
    const r = demoReport;
    return (
      <AdminShell active="reports" title="Reports">
        <section className="metric-grid" aria-label="Summary">
          <MetricCard label="Sales" icon="chart" value={formatTakaGrouped(r.salesMinor)} hint={`${r.orders} orders in the last 30 days`} tone="brand" />
          <MetricCard label="Average order" icon="receipt" value={formatTakaGrouped(Math.round(r.salesMinor / r.orders))} hint="Sales divided by orders" />
          <MetricCard label="Platform commission" icon="wallet" value={formatTakaGrouped(r.commissionMinor)} hint="Earned on the items sold" />
          <MetricCard label="Delivery collected" icon="box" value={formatTakaGrouped(r.deliveryMinor)} hint="Fees charged to shoppers" />
          <MetricCard label="Discounts given" icon="tag" value={formatTakaGrouped(r.discountMinor)} hint="Coupons, paid by the platform" />
        </section>
        <section className="portal-panel" aria-labelledby="daily-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="daily-heading">Sales by day</h2>
          </div>
          <SalesChart points={demoSales} />
        </section>
        <section className="portal-panel" aria-labelledby="status-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="status-heading">Orders by status</h2>
          </div>
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Status</th>
                  <th scope="col" className="data-table__th is-numeric">Orders</th>
                </tr>
              </thead>
              <tbody>
                {r.byStatus.map(([status, count]) => (
                  <tr key={status}>
                    <td><StatusPill status={status} label={ORDER_STATUS_LABELS[status]} /></td>
                    <td className="is-numeric">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="portal-panel" aria-labelledby="stores-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="stores-heading">Top stores</h2>
          </div>
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Store</th>
                  <th scope="col" className="data-table__th is-numeric">Orders</th>
                  <th scope="col" className="data-table__th is-numeric">Sales</th>
                </tr>
              </thead>
              <tbody>
                {r.topStores.map((st) => (
                  <tr key={st.name}>
                    <td><span className="data-table__strong">{st.name}</span></td>
                    <td className="is-numeric">{st.orders}</td>
                    <td className="is-numeric">{formatTaka(st.salesMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </AdminShell>
    );
  }

  const key = parseRangeKey(typeof searchParams.range === "string" ? searchParams.range : undefined);
  const range = resolveRange(key);
  const report = await loadReport(range);

  const points = report.daily.map((d) => ({ date: new Date(`${d.day}T12:00:00Z`), totalMinor: d.minor }));
  const statusRows = STATUS_ORDER.map((s) => report.byStatus.find((r) => r.status === s) ?? { status: s, count: 0, totalMinor: 0 });
  const empty = report.orderCount === 0;

  return (
    <AdminShell
      active="reports"
      title="Reports"
      actions={
        <a className="btn btn--outline" href={`/api/admin/reports/orders?range=${key}`}>
          Download orders (CSV)
        </a>
      }
    >
      <section className="portal-panel">
        <nav className="filter-tabs" aria-label="Report period">
          {REPORT_RANGES.map((r) => {
            const isActive = r.key === key;
            return (
              <Link
                key={r.key}
                className={isActive ? "filter-tabs__tab is-active" : "filter-tabs__tab"}
                href={`${BASE_PATH}?range=${r.key}`}
                aria-current={isActive ? "page" : undefined}
              >
                {r.label}
              </Link>
            );
          })}
        </nav>
        <p className="muted-note">
          Sales are orders that are not cancelled, including ones still waiting for payment, placed {range.days[0]} to{" "}
          {range.days[range.days.length - 1]} (Bangladesh time).
        </p>
      </section>

      <section className="metric-grid" aria-label="Summary">
        <MetricCard label="Sales" value={formatTaka(report.salesMinor)} hint={`${report.orderCount} order${report.orderCount === 1 ? "" : "s"}`} tone="brand" />
        <MetricCard label="Average order" value={formatTaka(report.averageMinor)} hint="Sales divided by orders" />
        <MetricCard label="Platform commission" value={formatTaka(report.commissionMinor)} hint="Earned on the items sold" />
        <MetricCard label="Delivery collected" value={formatTaka(report.deliveryMinor)} hint="Fees charged to shoppers" />
        <MetricCard label="Discounts given" value={formatTaka(report.discountMinor)} hint="Coupons, paid by the platform" />
      </section>

      <section className="portal-panel" aria-labelledby="daily-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="daily-heading">
            Sales by day
          </h2>
        </div>
        {empty ? <p className="portal-panel__empty">No sales in this period.</p> : <SalesChart points={points} />}
      </section>

      <section className="portal-panel" aria-labelledby="status-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="status-heading">
            Orders by status
          </h2>
        </div>
        <div className="data-table__scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col" className="data-table__th">Status</th>
                <th scope="col" className="data-table__th is-numeric">Orders</th>
                <th scope="col" className="data-table__th is-numeric">Order value</th>
              </tr>
            </thead>
            <tbody>
              {statusRows.map((s) => (
                <tr key={s.status}>
                  <td>{ORDER_STATUS_LABELS[s.status]}</td>
                  <td className="is-numeric">{s.count}</td>
                  <td className="is-numeric">{formatTaka(s.totalMinor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="portal-panel" aria-labelledby="method-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="method-heading">
            Payment methods
          </h2>
        </div>
        {report.byMethod.length === 0 ? (
          <p className="portal-panel__empty">No sales in this period.</p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Method</th>
                  <th scope="col" className="data-table__th is-numeric">Orders</th>
                  <th scope="col" className="data-table__th is-numeric">Sales</th>
                </tr>
              </thead>
              <tbody>
                {report.byMethod.map((m) => (
                  <tr key={m.method}>
                    <td>{PAYMENT_METHOD_LABELS[m.method]}</td>
                    <td className="is-numeric">{m.count}</td>
                    <td className="is-numeric">{formatTaka(m.totalMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="portal-panel" aria-labelledby="top-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="top-heading">
            Top products
          </h2>
        </div>
        {report.topProducts.length === 0 ? (
          <p className="portal-panel__empty">No sales in this period.</p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th">Store</th>
                  <th scope="col" className="data-table__th is-numeric">Units</th>
                  <th scope="col" className="data-table__th is-numeric">Sales</th>
                </tr>
              </thead>
              <tbody>
                {report.topProducts.map((p) => (
                  <tr key={p.productId}>
                    <td>
                      {p.slug ? (
                        <Link className="data-table__link" href={`/product/${p.slug}`}>
                          {p.title}
                        </Link>
                      ) : (
                        p.title
                      )}
                    </td>
                    <td>{p.store}</td>
                    <td className="is-numeric">{p.units}</td>
                    <td className="is-numeric">{formatTaka(p.salesMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="portal-panel" aria-labelledby="vendor-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="vendor-heading">
            Stores
          </h2>
        </div>
        {report.vendors.length === 0 ? (
          <p className="portal-panel__empty">No sales in this period.</p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Store</th>
                  <th scope="col" className="data-table__th is-numeric">Units</th>
                  <th scope="col" className="data-table__th is-numeric">Item sales</th>
                  <th scope="col" className="data-table__th is-numeric">Our commission</th>
                  <th scope="col" className="data-table__th is-numeric">Store earns</th>
                </tr>
              </thead>
              <tbody>
                {report.vendors.map((v) => (
                  <tr key={v.vendorId}>
                    <td>{v.store}</td>
                    <td className="is-numeric">{v.units}</td>
                    <td className="is-numeric">{formatTaka(v.salesMinor)}</td>
                    <td className="is-numeric">{formatTaka(v.commissionMinor)}</td>
                    <td className="is-numeric">{formatTaka(v.payableMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="portal-panel" aria-labelledby="coupon-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="coupon-heading">
            Coupons used
          </h2>
          <Link className="btn btn--text" href="/admin/coupons">
            Manage coupons
          </Link>
        </div>
        {report.coupons.length === 0 ? (
          <p className="portal-panel__empty">No coupons were used in this period.</p>
        ) : (
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Code</th>
                  <th scope="col" className="data-table__th is-numeric">Orders</th>
                  <th scope="col" className="data-table__th is-numeric">Discount given</th>
                </tr>
              </thead>
              <tbody>
                {report.coupons.map((c) => (
                  <tr key={c.code}>
                    <td>
                      <code className="order-ref">{c.code}</code>
                    </td>
                    <td className="is-numeric">{c.count}</td>
                    <td className="is-numeric">{formatTaka(c.discountMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminShell>
  );
}
