import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import OrderSteps, { orderSteps } from "@/components/account/OrderSteps";
import StatusPill from "@/components/portal/StatusPill";
import CancelOrderButton from "@/components/account/CancelOrderButton";
import PaymentReferenceForm from "@/components/account/PaymentReferenceForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoCustomerOrder } from "@/lib/demo-account";
import { getSessionUserId } from "@/lib/customer";
import { loadSiteContent } from "@/lib/site";
import { formatTaka, toMinor } from "@/lib/money";
import { humanCourierStatus } from "@/lib/courier";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-status";

/**
 * One order for its customer (UI-9): progress, payment instructions and the
 * transaction-ID form for bKash/Nagad, the lines grouped by store, delivery
 * details and totals. Only the account that placed the order can open it; any
 * other id is a 404, the same as an order that does not exist.
 */
export const dynamic = "force-dynamic";

export default async function MyOrderPage({ params }: { params: { id: string } }) {
  if (isDemoMode) {
    const demo = demoCustomerOrder(params.id);
    if (!demo) notFound();
    const prepaid = demo.paymentMethod !== "COD";
    const { steps, currentIndex } = orderSteps(demo.status, prepaid, demo.paymentStatus === "VERIFIED");
    const cancelled = demo.status === "CANCELLED";
    return (
      <>
        <p className="account__crumb">
          <Link href="/account/orders">← My orders</Link>
        </p>
        <div className="account__head">
          <h1 className="account__title">
            Order <code className="order-ref">{demo.ref}</code>
          </h1>
          <StatusPill status={demo.status} label={ORDER_STATUS_LABELS[demo.status]} />
        </div>
        <p className="muted-note">Placed {demo.createdAt.toISOString().slice(0, 10)}</p>
        <section className="portal-panel" aria-labelledby="progress-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="progress-heading">{cancelled ? "Order cancelled" : "Progress"}</h2>
          </div>
          {cancelled ? (
            <p className="portal-form__hint">This order was cancelled. Your payment was refunded.</p>
          ) : (
            <OrderSteps steps={steps} currentIndex={currentIndex} />
          )}
        </section>
        <section className="portal-panel" aria-label="Items">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title">Items</h2>
          </div>
          <div className="data-table__scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col" className="data-table__th">Product</th>
                  <th scope="col" className="data-table__th is-numeric">Qty</th>
                  <th scope="col" className="data-table__th is-numeric">Price</th>
                  <th scope="col" className="data-table__th is-numeric">Total</th>
                </tr>
              </thead>
              <tbody>
                {demo.items.map((item) => (
                  <tr key={item.slug}>
                    <td>
                      <Link className="data-table__link" href={`/product/${item.slug}`}>{item.title}</Link>
                      <span className="muted-block">Ships from {item.store}</span>
                    </td>
                    <td className="is-numeric">{item.qty}</td>
                    <td className="is-numeric">{formatTaka(item.unitMinor)}</td>
                    <td className="is-numeric">{formatTaka(item.lineMinor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="portal-panel" aria-labelledby="totals-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="totals-heading">Payment and totals</h2>
          </div>
          <dl className="order-facts">
            <dt>Method</dt>
            <dd>{PAYMENT_METHOD_LABELS[demo.paymentMethod]}</dd>
            <dt>Delivery to</dt>
            <dd className="order-facts__address">{demo.shippingName}, {demo.shippingPhone}, {demo.shippingAddress}</dd>
            <dt>Subtotal</dt>
            <dd>{formatTaka(demo.subtotalMinor)}</dd>
            <dt>Delivery</dt>
            <dd>{formatTaka(demo.deliveryMinor)}</dd>
            {demo.discountMinor > 0 ? (
              <>
                <dt>Discount</dt>
                <dd>−{formatTaka(demo.discountMinor)}</dd>
              </>
            ) : null}
            <dt>Total</dt>
            <dd><strong>{formatTaka(demo.totalMinor)}</strong></dd>
          </dl>
        </section>
      </>
    );
  }

  const customerId = await getSessionUserId();
  if (!customerId) redirect(`/login?callbackUrl=/account/orders/${params.id}`);

  const [order, site] = await Promise.all([
    prisma.order.findFirst({
      where: { id: params.id, customerId },
      include: {
        items: {
          include: {
            product: { select: { title: true, slug: true } },
            vendor: { select: { id: true, storeName: true } },
          },
          orderBy: { id: "asc" },
        },
        // Only parcels the courier really has; failed or cancelled attempts are internal.
        courierBookings: {
          where: { status: { in: ["booked", "delivered", "returned"] } },
          select: { vendorId: true, status: true, courierStatus: true, trackingCode: true, trackingUrl: true },
        },
      },
    }),
    loadSiteContent(),
  ]);
  if (!order) notFound();

  // On a delivered order each product links to its review box ("Write" or "Edit").
  const reviewed =
    order.status === "DELIVERED"
      ? new Set(
          (
            await prisma.review.findMany({
              where: { customerId, productId: { in: order.items.map((i) => i.productId) } },
              select: { productId: true },
            })
          ).map((r) => r.productId),
        )
      : new Set<string>();

  const prepaid = order.paymentMethod !== "COD";
  const cancelled = order.status === "CANCELLED";
  const { steps, currentIndex } = orderSteps(order.status, prepaid, order.paymentStatus === "VERIFIED");

  const merchantNumber =
    order.paymentMethod === "BKASH" ? site.settings["pay.bkash.number"] : order.paymentMethod === "NAGAD" ? site.settings["pay.nagad.number"] : "";
  const awaitingPayment = prepaid && !cancelled && (order.paymentStatus === "PENDING_VERIFICATION" || order.paymentStatus === "FAILED");
  const canCancel = order.status === "PENDING_PAYMENT" && (order.paymentStatus === "PENDING_VERIFICATION" || order.paymentStatus === "FAILED");

  const groups = new Map<string, { vendorId: string; storeName: string; items: typeof order.items }>();
  for (const item of order.items) {
    const group = groups.get(item.vendor.id) ?? { vendorId: item.vendor.id, storeName: item.vendor.storeName, items: [] };
    group.items.push(item);
    groups.set(item.vendor.id, group);
  }

  return (
    <>
        <p className="account__crumb">
          <Link href="/account/orders">← My orders</Link>
        </p>
        <h1 className="account__title">
          Order <code className="order-ref">{order.id.slice(-8)}</code>
        </h1>
        <p className="muted-note">
          Placed {order.createdAt.toISOString().slice(0, 10)} · full order number {order.id}
        </p>

        <section className="portal-panel" aria-labelledby="progress-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="progress-heading">
              {cancelled ? "Order cancelled" : "Progress"}
            </h2>
          </div>
          {cancelled ? (
            <p className="portal-form__hint">
              This order was cancelled.
              {order.paymentStatus === "REFUNDED" ? " Your payment was refunded." : null}
            </p>
          ) : (
            <OrderSteps steps={steps} currentIndex={currentIndex} />
          )}
          {canCancel ? <CancelOrderButton orderId={order.id} /> : null}
        </section>

        <section className="portal-panel" aria-labelledby="payment-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="payment-heading">
              Payment
            </h2>
          </div>
          <dl className="order-facts">
            <dt>Method</dt>
            <dd>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
            <dt>Status</dt>
            <dd>{PAYMENT_STATUS_LABELS[order.paymentStatus]}</dd>
            {order.paymentReference ? (
              <>
                <dt>Transaction ID</dt>
                <dd>{order.paymentReference}</dd>
              </>
            ) : null}
          </dl>

          {!prepaid ? (
            <p className="portal-form__hint">Pay {formatTaka(toMinor(order.total))} in cash when your order arrives.</p>
          ) : null}

          {prepaid && order.paymentStatus === "VERIFIED" ? (
            <p className="portal-form__hint">We have confirmed your payment. Thank you.</p>
          ) : null}

          {awaitingPayment ? (
            <>
              {order.paymentStatus === "FAILED" ? (
                <p className="portal-form__hint is-error" role="status">
                  We could not match your payment. Check the transaction ID and the number, then send them again.
                </p>
              ) : null}
              {merchantNumber ? (
                <ol className="pay-steps">
                  <li>
                    Send <strong>{formatTaka(toMinor(order.total))}</strong> to {PAYMENT_METHOD_LABELS[order.paymentMethod]} number{" "}
                    <strong>{merchantNumber}</strong> (Send Money).
                  </li>
                  <li>Copy the transaction ID from the confirmation message.</li>
                  <li>Enter it below with the number you paid from.</li>
                </ol>
              ) : (
                <p className="portal-form__hint">
                  The payment number for {PAYMENT_METHOD_LABELS[order.paymentMethod]} is not published yet. Contact support with your
                  order number to get it.
                </p>
              )}
              <PaymentReferenceForm
                orderId={order.id}
                initialReference={order.paymentReference}
                initialSender={order.paymentSender}
              />
            </>
          ) : null}
        </section>

        <section className="portal-panel" aria-labelledby="delivery-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="delivery-heading">
              Delivery
            </h2>
          </div>
          <dl className="order-facts">
            <dt>Name</dt>
            <dd>{order.shippingName}</dd>
            <dt>Phone</dt>
            <dd>{order.shippingPhone}</dd>
            <dt>Address</dt>
            <dd className="order-facts__address">{order.shippingAddress}</dd>
          </dl>
        </section>

        {[...groups.values()].map((group) => (
          <section className="portal-panel" key={group.storeName} aria-label={`Items from ${group.storeName}`}>
            <div className="portal-panel__head">
              <h2 className="portal-panel__title">Ships from: {group.storeName}</h2>
            </div>
            {(() => {
              const parcel = order.courierBookings.find((b) => b.vendorId === group.vendorId);
              if (!parcel) return null;
              return (
                <p className="portal-form__hint" data-testid="parcel-tracking">
                  Courier: <strong>{humanCourierStatus(parcel.courierStatus ?? parcel.status)}</strong>
                  {parcel.trackingCode ? (
                    <>
                      {" "}
                      · Tracking code{" "}
                      {parcel.trackingUrl ? (
                        <a className="data-table__link" href={parcel.trackingUrl} target="_blank" rel="noopener noreferrer">
                          {parcel.trackingCode}
                        </a>
                      ) : (
                        parcel.trackingCode
                      )}
                    </>
                  ) : null}
                </p>
              );
            })()}
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col" className="data-table__th">Product</th>
                    <th scope="col" className="data-table__th is-numeric">Qty</th>
                    <th scope="col" className="data-table__th is-numeric">Price</th>
                    <th scope="col" className="data-table__th is-numeric">Total</th>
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
                        {order.status === "DELIVERED" ? (
                          <span className="muted-inline">
                            {" · "}
                            <Link className="data-table__link" href={`/product/${item.product.slug}#write-review`}>
                              {reviewed.has(item.productId) ? "Edit your review" : "Write a review"}
                            </Link>
                          </span>
                        ) : null}
                      </td>
                      <td className="is-numeric">{item.quantity}</td>
                      <td className="is-numeric">{formatTaka(toMinor(item.unitPrice))}</td>
                      <td className="is-numeric">{formatTaka(toMinor(item.lineTotal))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <section className="portal-panel" aria-labelledby="totals-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="totals-heading">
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
    </>
  );
}
