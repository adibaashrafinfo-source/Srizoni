"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_NEXT,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_NEXT,
  checkOrderChange,
  type OrderState,
  type OrderStatusValue,
  type PaymentStatusValue,
} from "@/lib/order-status";

/**
 * Admin control for one order: order status and payment status, offering only
 * the moves src/lib/order-status.ts allows. The same rules run on the server.
 */
export default function OrderStatusForm({ orderId, current }: { orderId: string; current: OrderState }) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatusValue>(current.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusValue>(current.paymentStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const statusOptions = [current.status, ...ORDER_STATUS_NEXT[current.status]];
  const paymentOptions = [current.paymentStatus, ...PAYMENT_STATUS_NEXT[current.paymentStatus]];

  if (statusOptions.length === 1 && paymentOptions.length === 1) {
    return <p className="portal-form__hint">This order is closed. Its status can no longer change.</p>;
  }

  const changed = status !== current.status || paymentStatus !== current.paymentStatus;
  const check = changed ? checkOrderChange(current, { status, paymentStatus }) : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!check || !check.ok) return;
    if (status === "CANCELLED" && current.status !== "CANCELLED") {
      const sure = window.confirm("Cancel this order? Its stock goes back on sale and its coupon use is freed.");
      if (!sure) return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(status !== current.status ? { status } : {}),
          ...(paymentStatus !== current.paymentStatus ? { paymentStatus } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ tone: "error", text: typeof data.error === "string" ? data.error : "Could not save. Try again." });
        return;
      }
      setMessage({ tone: "ok", text: "Saved." });
      router.refresh();
    } catch {
      setMessage({ tone: "error", text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="portal-form" onSubmit={save}>
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="order-status">
            Order status
          </label>
          <select
            id="order-status"
            className="portal-form__input"
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatusValue)}
            disabled={busy}
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s === current.status ? `${ORDER_STATUS_LABELS[s]} (now)` : ORDER_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="payment-status">
            Payment ({PAYMENT_METHOD_LABELS[current.paymentMethod]})
          </label>
          <select
            id="payment-status"
            className="portal-form__input"
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value as PaymentStatusValue)}
            disabled={busy}
          >
            {paymentOptions.map((s) => (
              <option key={s} value={s}>
                {s === current.paymentStatus ? `${PAYMENT_STATUS_LABELS[s]} (now)` : PAYMENT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {check && !check.ok ? (
        <p className="portal-form__hint is-error" role="status">
          {check.error}
        </p>
      ) : null}
      {message ? (
        <p className={message.tone === "error" ? "portal-form__hint is-error" : "portal-form__hint"} role="status">
          {message.text}
        </p>
      ) : null}

      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy || !check || !check.ok}>
          {busy ? "Saving…" : "Save status"}
        </button>
      </div>
    </form>
  );
}
