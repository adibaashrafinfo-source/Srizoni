import Link from "next/link";
import { redirect } from "next/navigation";
import Footer from "@/components/home/Footer";
import { Pager, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { formatTaka, toMinor } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/order-status";

/**
 * "My orders" (UI-9): the signed-in customer's own orders, newest first. The
 * query is scoped by the session's user id, never by anything in the URL.
 * Prepaid orders that still need the customer's transaction ID are flagged.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/account/orders";
const PAGE_SIZE = 10;

export default async function MyOrdersPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (isDemoMode) {
    return (
      <>
        <main className="container account">
          <h1 className="account__title">My orders</h1>
          <div className="portal-notice" role="status">
            <p className="portal-notice__body">Preview mode: there are no accounts or orders. Connect a database to try this.</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const customerId = await getSessionUserId();
  if (!customerId) redirect(`/login?callbackUrl=${BASE_PATH}`);

  const { page } = readTableParams(searchParams, ["createdAt"] as const, { sort: "createdAt", dir: "desc" });

  const [total, orders] = await Promise.all([
    prisma.order.count({ where: { customerId } }),
    prisma.order.findMany({
      where: { customerId },
      include: { _count: { select: { items: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return (
    <>
      <main className="container account">
        <div className="account__head">
          <h1 className="account__title">My orders</h1>
          <Link className="btn btn--outline" href="/account/settings">
            Account settings
          </Link>
        </div>
        <section className="portal-panel">
          {total === 0 ? (
            <p className="portal-panel__empty">
              You have not placed an order yet. <Link href="/">Start shopping</Link>
            </p>
          ) : (
            <>
              <div className="data-table__scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col" className="data-table__th">Placed</th>
                      <th scope="col" className="data-table__th">Order</th>
                      <th scope="col" className="data-table__th is-numeric">Items</th>
                      <th scope="col" className="data-table__th is-numeric">Total</th>
                      <th scope="col" className="data-table__th">Payment</th>
                      <th scope="col" className="data-table__th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const needsDetails =
                        order.paymentMethod !== "COD" &&
                        order.status !== "CANCELLED" &&
                        order.paymentReference === null &&
                        order.paymentStatus !== "VERIFIED";
                      return (
                        <tr key={order.id}>
                          <td>{order.createdAt.toISOString().slice(0, 10)}</td>
                          <td>
                            <Link className="data-table__link" href={`${BASE_PATH}/${order.id}`}>
                              <code className="order-ref">{order.id.slice(-8)}</code>
                            </Link>
                          </td>
                          <td className="is-numeric">{order._count.items}</td>
                          <td className="is-numeric">{formatTaka(toMinor(order.total))}</td>
                          <td>
                            {PAYMENT_METHOD_LABELS[order.paymentMethod]}{" "}
                            <span className={needsDetails ? "status-pill is-warn" : "status-pill"}>
                              {needsDetails ? "Send payment details" : PAYMENT_STATUS_LABELS[order.paymentStatus]}
                            </span>
                          </td>
                          <td>
                            <span className={order.status === "DELIVERED" ? "status-pill is-live" : "status-pill"}>
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pager basePath={BASE_PATH} sort="createdAt" dir="desc" page={page} pageSize={PAGE_SIZE} total={total} />
            </>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
