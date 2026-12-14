import Link from "next/link";
import StatusPill from "@/components/portal/StatusPill";
import type { Prisma } from "@prisma/client";
import AdminShell from "@/components/admin/AdminShell";
import { Pager, SortHeader, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoAdminOrders } from "@/lib/demo-portal";
import { formatTaka, toMinor } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/order-status";

/**
 * Admin orders (UI-8): every order, newest first, filterable by status, with a
 * "Payment to verify" queue for bKash/Nagad orders that are still waiting for
 * manual verification (CLAUDE.md). Each row opens the order page.
 *
 * Guarded by src/middleware.ts (role ADMIN); PATCH /api/admin/orders/[id] re-checks it.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/orders";
const PAGE_SIZE = 20;
const SORTABLE = ["createdAt", "total"] as const;

const FILTERS: { key: string; label: string; where: Prisma.OrderWhereInput }[] = [
  { key: "", label: "All", where: {} },
  {
    key: "VERIFY",
    label: "Payment to verify",
    where: { paymentMethod: { in: ["BKASH", "NAGAD"] }, paymentStatus: "PENDING_VERIFICATION", status: { not: "CANCELLED" } },
  },
  { key: "PENDING_PAYMENT", label: "Pending payment", where: { status: "PENDING_PAYMENT" } },
  { key: "PAID", label: "Paid", where: { status: "PAID" } },
  { key: "PROCESSING", label: "Processing", where: { status: "PROCESSING" } },
  { key: "SHIPPED", label: "Shipped", where: { status: "SHIPPED" } },
  { key: "DELIVERED", label: "Delivered", where: { status: "DELIVERED" } },
  { key: "CANCELLED", label: "Cancelled", where: { status: "CANCELLED" } },
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (isDemoMode) {
    return (
      <AdminShell active="orders" title="Orders">
        <section className="portal-panel">
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Order</th>
                  <th scope="col" className="data-table__th">Customer</th>
                  <th scope="col" className="data-table__th is-numeric">Items</th>
                  <th scope="col" className="data-table__th is-numeric">Total</th>
                  <th scope="col" className="data-table__th">Payment</th>
                  <th scope="col" className="data-table__th">Status</th>
                </tr>
              </thead>
              <tbody>
                {demoAdminOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <code className="order-ref">{order.ref}</code>
                      <span className="muted-block">{order.createdAt.toISOString().slice(0, 10)}</span>
                    </td>
                    <td>
                      {order.customer}
                      <span className="muted-inline"> · {order.phone}</span>
                    </td>
                    <td className="is-numeric">{order.items}</td>
                    <td className="is-numeric">{formatTaka(order.totalMinor)}</td>
                    <td>
                      {order.paymentMethod}{" "}
                      <StatusPill status={order.paymentStatus} />
                    </td>
                    <td><StatusPill status={order.status} /></td>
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
  const rawFilter = typeof searchParams.filter === "string" ? searchParams.filter : "";
  const filter = FILTERS.find((f) => f.key === rawFilter && f.key !== "") ?? FILTERS[0];

  const [total, orders, counts] = await Promise.all([
    prisma.order.count({ where: filter.where }),
    prisma.order.findMany({
      where: filter.where,
      include: { _count: { select: { items: true } } },
      orderBy: { [sort]: dir },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    Promise.all(FILTERS.map((f) => prisma.order.count({ where: f.where }))),
  ]);

  const params = filter.key === "" ? undefined : { filter: filter.key };
  const header = { basePath: BASE_PATH, sort, dir, params };

  return (
    <AdminShell active="orders" title="Orders">
      <section className="portal-panel">
        <nav className="filter-tabs" aria-label="Filter orders">
          {FILTERS.map((f, i) => {
            const isActive = f.key === filter.key;
            return (
              <Link
                key={f.key || "all"}
                className={isActive ? "filter-tabs__tab is-active" : "filter-tabs__tab"}
                href={f.key ? `${BASE_PATH}?filter=${f.key}` : BASE_PATH}
                aria-current={isActive ? "page" : undefined}
              >
                {f.label}
                <span className="filter-tabs__count">{counts[i]}</span>
              </Link>
            );
          })}
        </nav>

        {total === 0 ? (
          <p className="portal-panel__empty">No orders match this filter.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Placed" column="createdAt" numeric {...header} />
                    <th scope="col" className="data-table__th">Order</th>
                    <th scope="col" className="data-table__th">Customer</th>
                    <th scope="col" className="data-table__th is-numeric">Lines</th>
                    <SortHeader label="Total" column="total" numeric {...header} />
                    <th scope="col" className="data-table__th">Payment</th>
                    <th scope="col" className="data-table__th">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const toVerify = order.paymentMethod !== "COD" && order.paymentStatus === "PENDING_VERIFICATION" && order.status !== "CANCELLED";
                    return (
                      <tr key={order.id}>
                        <td className="is-numeric">{order.createdAt.toISOString().slice(0, 10)}</td>
                        <td>
                          <Link className="data-table__link" href={`/admin/orders/${order.id}`}>
                            <code className="order-ref">{order.id.slice(-8)}</code>
                          </Link>
                        </td>
                        <td>
                          {order.shippingName}
                          <span className="muted-inline"> · {order.shippingPhone}</span>
                        </td>
                        <td className="is-numeric">{order._count.items}</td>
                        <td className="is-numeric">{formatTaka(toMinor(order.total))}</td>
                        <td>
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}{" "}
                          <StatusPill status={toVerify ? "PENDING_VERIFICATION" : order.paymentStatus} label={PAYMENT_STATUS_LABELS[order.paymentStatus]} />
                        </td>
                        <td>
                          <StatusPill status={order.status} label={ORDER_STATUS_LABELS[order.status]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} params={params} />
          </>
        )}
      </section>
    </AdminShell>
  );
}
