import Link from "next/link";
import StatusPill from "@/components/portal/StatusPill";
import Icon from "@/components/portal/Icon";
import { formatTaka } from "@/lib/money";
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/order-status";
import type { OrderStatusValue, PaymentMethodValue, PaymentStatusValue } from "@/lib/order-status";

/** One order in a list: number, date, what it is, the total, and where it stands. */
export default function OrderCard({
  href,
  shortId,
  placed,
  itemCount,
  totalMinor,
  status,
  paymentMethod,
  paymentStatus,
  needsDetails,
}: {
  href: string;
  shortId: string;
  placed: string;
  itemCount: number;
  totalMinor: number;
  status: OrderStatusValue;
  paymentMethod: PaymentMethodValue;
  paymentStatus: PaymentStatusValue;
  needsDetails: boolean;
}) {
  return (
    <article className="order-card">
      <div className="order-card__main">
        <Link className="order-card__ref" href={href}>
          Order <code className="order-ref">{shortId}</code>
        </Link>
        <span className="order-card__meta">
          Placed {placed} · {itemCount} item{itemCount === 1 ? "" : "s"}
        </span>
        <span className="order-card__pay">
          {PAYMENT_METHOD_LABELS[paymentMethod]}{" "}
          <StatusPill
            status={needsDetails ? "PENDING" : paymentStatus}
            label={needsDetails ? "Send payment details" : PAYMENT_STATUS_LABELS[paymentStatus]}
          />
        </span>
      </div>
      <div className="order-card__side">
        <StatusPill status={status} label={ORDER_STATUS_LABELS[status]} />
        <strong className="order-card__total">{formatTaka(totalMinor)}</strong>
        <Link className="btn btn--outline" href={href}>
          View order <Icon name="chevron" />
        </Link>
      </div>
    </article>
  );
}
