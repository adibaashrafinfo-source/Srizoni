import Link from "next/link";
import { redirect } from "next/navigation";
import MetricCard from "@/components/vendor/MetricCard";
import DashHero from "@/components/portal/DashHero";
import OrderCard from "@/components/account/OrderCard";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoCustomer, demoCustomerOrders } from "@/lib/demo-account";
import { getSessionUserId } from "@/lib/customer";
import { formatTakaGrouped, toMinor } from "@/lib/money";
import type { OrderStatusValue, PaymentMethodValue, PaymentStatusValue } from "@/lib/order-status";

/**
 * Account overview: a greeting, four numbers, anything that needs the customer's
 * attention (a bKash/Nagad order waiting for its transaction ID), and the latest
 * three orders. Every query is scoped by the session's user id.
 */
export const dynamic = "force-dynamic";

type Row = {
  href: string;
  shortId: string;
  placed: string;
  itemCount: number;
  totalMinor: number;
  status: OrderStatusValue;
  paymentMethod: PaymentMethodValue;
  paymentStatus: PaymentStatusValue;
  needsDetails: boolean;
};

const OPEN: OrderStatusValue[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED"];

export default async function AccountPage() {
  let firstName: string;
  let counts: { all: number; open: number; delivered: number; spentMinor: number };
  let recent: Row[];

  if (isDemoMode) {
    firstName = demoCustomer.name.split(" ")[0];
    const live = demoCustomerOrders.filter((o) => o.status !== "CANCELLED");
    counts = {
      all: demoCustomerOrders.length,
      open: demoCustomerOrders.filter((o) => OPEN.includes(o.status)).length,
      delivered: demoCustomerOrders.filter((o) => o.status === "DELIVERED").length,
      spentMinor: live.reduce((s, o) => s + o.totalMinor, 0),
    };
    recent = demoCustomerOrders.slice(0, 3).map((o) => ({
      href: `/account/orders/${o.id}`,
      shortId: o.ref,
      placed: o.createdAt.toISOString().slice(0, 10),
      itemCount: o.itemCount,
      totalMinor: o.totalMinor,
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      needsDetails: o.needsDetails,
    }));
  } else {
    const customerId = await getSessionUserId();
    if (!customerId) redirect("/login?callbackUrl=/account");

    const [user, all, open, delivered, spent, latest] = await Promise.all([
      prisma.user.findUnique({ where: { id: customerId }, select: { name: true } }),
      prisma.order.count({ where: { customerId } }),
      prisma.order.count({ where: { customerId, status: { in: OPEN } } }),
      prisma.order.count({ where: { customerId, status: "DELIVERED" } }),
      prisma.order.findMany({ where: { customerId, status: { not: "CANCELLED" } }, select: { total: true } }),
      prisma.order.findMany({
        where: { customerId },
        include: { _count: { select: { items: true } } },
        orderBy: { createdAt: "desc" },
        take: 3,
      }),
    ]);
    if (!user) redirect("/login?callbackUrl=/account");
    firstName = (user.name ?? "").trim().split(/\s+/)[0] || "there";
    counts = { all, open, delivered, spentMinor: spent.reduce((s: number, o) => s + toMinor(o.total), 0) };
    recent = latest.map((order) => ({
      href: `/account/orders/${order.id}`,
      shortId: order.id.slice(-8),
      placed: order.createdAt.toISOString().slice(0, 10),
      itemCount: order._count.items,
      totalMinor: toMinor(order.total),
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      needsDetails:
        order.paymentMethod !== "COD" &&
        order.status !== "CANCELLED" &&
        order.paymentReference === null &&
        order.paymentStatus !== "VERIFIED",
    }));
  }

  const waiting = recent.filter((r) => r.needsDetails);

  return (
    <>
      <DashHero as="h1" eyebrow="My account" title={`Hello, ${firstName}`} text="Here is what is happening with your orders.">
        <Link className="btn btn--accent" href="/">
          Continue shopping
        </Link>
        <Link className="btn btn--glass" href="/account/orders">
          My orders
        </Link>
      </DashHero>

      <section className="metric-grid" aria-label="Your orders at a glance">
        <MetricCard label="Orders" icon="receipt" value={String(counts.all)} hint="All time" />
        <MetricCard label="On the way" icon="box" value={String(counts.open)} hint="Not delivered yet" />
        <MetricCard label="Delivered" icon="home" value={String(counts.delivered)} hint="Arrived safely" />
        <MetricCard label="Total spent" icon="wallet" value={formatTakaGrouped(counts.spentMinor)} hint="Cancelled orders excluded" tone="brand" />
      </section>

      {waiting.length > 0 ? (
        <section className="acct__attention" aria-labelledby="attention-heading">
          <h2 className="acct__attention-title" id="attention-heading">
            Needs your attention
          </h2>
          <p className="acct__attention-body">
            {waiting.length === 1 ? "One order is" : `${waiting.length} orders are`} waiting for your bKash or Nagad transaction ID. We can only
            confirm payment once you send it.
          </p>
          <Link className="btn btn--primary" href={waiting[0].href}>
            Send payment details
          </Link>
        </section>
      ) : null}

      <section aria-labelledby="recent-heading" className="acct__section">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="recent-heading">
            Recent orders
          </h2>
          {counts.all > 0 ? (
            <Link className="btn btn--text" href="/account/orders">
              View all
            </Link>
          ) : null}
        </div>
        {recent.length === 0 ? (
          <div className="portal-panel">
            <p className="portal-panel__empty">
              You have not placed an order yet. <Link href="/">Start shopping</Link>
            </p>
          </div>
        ) : (
          <div className="order-list">
            {recent.map((r) => (
              <OrderCard key={r.href} {...r} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
