import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OrderStatusForm from "@/components/admin/OrderStatusForm";
import CourierPanel, { type CourierRow } from "@/components/admin/CourierPanel";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { formatTaka, toMinor } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/order-status";
import { bookingBlockedReason, parcelsForOrder } from "@/lib/courier";
import { steadfastConfig } from "@/lib/steadfast";

/**
 * One order for the admin (UI-8): who ordered, where it goes, each store's
 * lines with the commission snapshot, the totals, and the status controls.
 * Lines are grouped by store because one Order holds several vendors' items
 * (CLAUDE.md).
 */
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({ params }: { params: { id: string } }) {
  if (isDemoMode) {
    return (
      <AdminShell active="orders" title="Order">
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">
            Preview mode: there is no database, so there are no orders. <Link href="/admin/orders">Back to orders</Link>
          </p>
        </div>
      </AdminShell>
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      customer: { select: { name: true, email: true } },
      items: {
        include: {
          product: { select: { title: true, slug: true, shippingFee: true } },
          vendor: { select: { id: true, storeName: true } },
        },
        orderBy: { id: "asc" },
      },
      courierBookings: true,
    },
  });
  if (!order) notFound();

  // Group lines by store, keeping the order they were stored in.
  const groups = new Map<string, { storeName: string; items: typeof order.items }>();
  for (const item of order.items) {
    const group = groups.get(item.vendor.id) ?? { storeName: item.vendor.storeName, items: [] };
    group.items.push(item);
    groups.set(item.vendor.id, group);
  }

  // One parcel per store, with what the rider collects for each.
  const parcels = parcelsForOrder({
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalMinor: toMinor(order.total),
    deliveryFeeMinor: toMinor(order.deliveryFee),
    discountMinor: toMinor(order.discount),
    lines: order.items.map((i) => ({
      vendorId: i.vendor.id,
      lineTotalMinor: toMinor(i.lineTotal),
      shippingFeeMinor: toMinor(i.product.shippingFee),
    })),
  });
  const courierRows: CourierRow[] = parcels.map((p) => {
    const group = groups.get(p.vendorId);
    const b = order.courierBookings.find((x) => x.vendorId === p.vendorId) ?? null;
    return {
      vendorId: p.vendorId,
      storeName: group?.storeName ?? "Store",
      items: (group?.items ?? []).map((i) => `${i.product.title} ×${i.quantity}`).join(", "),
      // Once booked, show what was actually sent to the courier.
      collect: formatTaka(b && b.status !== "failed" && b.status !== "cancelled" ? toMinor(b.codAmount) : p.codMinor),
      booking: b
        ? {
            status: b.status as NonNullable<CourierRow["booking"]>["status"],
            courierStatus: b.courierStatus,
            trackingCode: b.trackingCode,
            trackingUrl: b.trackingUrl,
            lastError: b.lastError,
            syncedAt: b.syncedAt ? b.syncedAt.toISOString() : null,
          }
        : null,
    };
  });

  return (
    <AdminShell
      active="orders"
      title={`Order ${order.id.slice(-8)}`}
      actions={
        <Link className="btn btn--outline" href="/admin/orders">
          All orders
        </Link>
      }
    >
      <section className="portal-panel" aria-labelledby="order-status-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="order-status-heading">
            Status
          </h2>
        </div>
        <dl className="order-facts">
          <dt>Order status</dt>
          <dd>{ORDER_STATUS_LABELS[order.status]}</dd>
          <dt>Payment</dt>
          <dd>
            {PAYMENT_METHOD_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
          </dd>
          {order.paymentMethod !== "COD" ? (
            <>
              <dt>Transaction ID</dt>
              <dd>{order.paymentReference ?? "Not sent yet"}</dd>
              <dt>Paid from</dt>
              <dd>{order.paymentSender ?? "Not sent yet"}</dd>
            </>
          ) : null}
          <dt>Placed</dt>
          <dd>{order.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC</dd>
        </dl>
        <OrderStatusForm
          orderId={order.id}
          current={{ status: order.status, paymentStatus: order.paymentStatus, paymentMethod: order.paymentMethod }}
        />
      </section>

      <section className="portal-panel" aria-labelledby="order-courier-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="order-courier-heading">
            Courier
          </h2>
        </div>
        <CourierPanel
          orderId={order.id}
          rows={courierRows}
          configured={steadfastConfig() !== null}
          blockedReason={bookingBlockedReason(order)}
          customerPhone={order.shippingPhone}
        />
      </section>

      <section className="portal-panel" aria-labelledby="order-ship-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="order-ship-heading">
            Customer and delivery
          </h2>
        </div>
        <dl className="order-facts">
          <dt>Account</dt>
          <dd>
            {order.customer.name ?? "No name"} <span className="muted-inline">· {order.customer.email}</span>
          </dd>
          <dt>Deliver to</dt>
          <dd>{order.shippingName}</dd>
          <dt>Phone</dt>
          <dd>{order.shippingPhone}</dd>
          <dt>Address</dt>
          <dd className="order-facts__address">{order.shippingAddress}</dd>
        </dl>
      </section>

      {[...groups.values()].map((group) => (
        <section className="portal-panel" key={group.storeName} aria-label={`Lines from ${group.storeName}`}>
          <div className="portal-panel__head">
            <h2 className="portal-panel__title">Ships from: {group.storeName}</h2>
          </div>
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th is-numeric">Qty</th>
                  <th scope="col" className="data-table__th is-numeric">Unit</th>
                  <th scope="col" className="data-table__th is-numeric">Line total</th>
                  <th scope="col" className="data-table__th is-numeric">Commission</th>
                  <th scope="col" className="data-table__th is-numeric">Store payable</th>
                  <th scope="col" className="data-table__th">Payout</th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link className="data-table__link" href={`/product/${item.product.slug}`}>
                        {item.product.title}
                      </Link>
                      {item.variantLabel ? <span className="muted-inline"> · {item.variantLabel}</span> : null}
                    </td>
                    <td className="is-numeric">{item.quantity}</td>
                    <td className="is-numeric">{formatTaka(toMinor(item.unitPrice))}</td>
                    <td className="is-numeric">{formatTaka(toMinor(item.lineTotal))}</td>
                    <td className="is-numeric">
                      {formatTaka(toMinor(item.commissionAmt))}
                      <span className="muted-inline"> ({Number(item.commissionPct)}%)</span>
                    </td>
                    <td className="is-numeric">{formatTaka(toMinor(item.vendorPayable))}</td>
                    <td>{item.payoutId ? "In a payout" : "Not yet"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="portal-panel" aria-labelledby="order-totals-heading">
        <div className="portal-panel__head">
          <h2 className="portal-panel__title" id="order-totals-heading">
            Totals
          </h2>
        </div>
        <dl className="order-facts">
          <dt>Subtotal</dt>
          <dd>{formatTaka(toMinor(order.subtotal))}</dd>
          <dt>Delivery</dt>
          <dd>{formatTaka(toMinor(order.deliveryFee))}</dd>
          {Number(order.discount) > 0 ? (
            <>
              <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
              <dd>−{formatTaka(toMinor(order.discount))}</dd>
            </>
          ) : null}
          <dt>Total</dt>
          <dd>
            <strong>{formatTaka(toMinor(order.total))}</strong>
          </dd>
        </dl>
      </section>
    </AdminShell>
  );
}
