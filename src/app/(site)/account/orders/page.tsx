import Link from "next/link";
import OrderCard from "@/components/account/OrderCard";
import { redirect } from "next/navigation";
import { Pager, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { toMinor } from "@/lib/money";
import { demoCustomerOrders } from "@/lib/demo-account";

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
        <div className="account__head">
          <h1 className="account__title">My orders</h1>
        </div>
        <div className="order-list">
          {demoCustomerOrders.map((order) => (
            <OrderCard
              key={order.id}
              href={`${BASE_PATH}/${order.id}`}
              shortId={order.ref}
              placed={order.createdAt.toISOString().slice(0, 10)}
              itemCount={order.itemCount}
              totalMinor={order.totalMinor}
              status={order.status}
              paymentMethod={order.paymentMethod}
              paymentStatus={order.paymentStatus}
              needsDetails={order.needsDetails}
            />
          ))}
        </div>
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
      <div className="account__head">
        <h1 className="account__title">My orders</h1>
        <Link className="btn btn--outline" href="/account/settings">
          Account settings
        </Link>
      </div>
      {total === 0 ? (
        <section className="portal-panel">
          <p className="portal-panel__empty">
            You have not placed an order yet. <Link href="/">Start shopping</Link>
          </p>
        </section>
      ) : (
        <>
          <div className="order-list">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                href={`${BASE_PATH}/${order.id}`}
                shortId={order.id.slice(-8)}
                placed={order.createdAt.toISOString().slice(0, 10)}
                itemCount={order._count.items}
                totalMinor={toMinor(order.total)}
                status={order.status}
                paymentMethod={order.paymentMethod}
                paymentStatus={order.paymentStatus}
                needsDetails={
                  order.paymentMethod !== "COD" &&
                  order.status !== "CANCELLED" &&
                  order.paymentReference === null &&
                  order.paymentStatus !== "VERIFIED"
                }
              />
            ))}
          </div>
          <Pager basePath={BASE_PATH} sort="createdAt" dir="desc" page={page} pageSize={PAGE_SIZE} total={total} />
        </>
      )}
    </>
  );
}
