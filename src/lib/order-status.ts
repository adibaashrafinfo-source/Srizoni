/**
 * Order and payment status rules for the admin order page (UI-8). Pure: no
 * database imports, so the client form and the API share the same rules.
 *
 * Why these rules:
 *  - bKash/Nagad start as manual verification (CLAUDE.md). A prepaid order must
 *    not move toward shipping until its payment is verified.
 *  - Cash on delivery is paid at the door, so it never passes through PAID.
 *  - Payouts are built from DELIVERED items, so DELIVERED requires the money to
 *    be verified (for COD: the cash was collected).
 *  - DELIVERED and CANCELLED are final. Only a cancelled order can be refunded.
 */

export const ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["PENDING_VERIFICATION", "VERIFIED", "FAILED", "REFUNDED"] as const;
export type PaymentStatusValue = (typeof PAYMENT_STATUSES)[number];

export type PaymentMethodValue = "BKASH" | "NAGAD" | "COD";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodValue, string> = {
  BKASH: "bKash",
  NAGAD: "Nagad",
  COD: "Cash on delivery",
};

export const ORDER_STATUS_NEXT: Record<OrderStatusValue, OrderStatusValue[]> = {
  PENDING_PAYMENT: ["PAID", "PROCESSING", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const PAYMENT_STATUS_NEXT: Record<PaymentStatusValue, PaymentStatusValue[]> = {
  PENDING_VERIFICATION: ["VERIFIED", "FAILED"],
  VERIFIED: ["REFUNDED"],
  FAILED: ["VERIFIED"],
  REFUNDED: [],
};

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  PENDING_PAYMENT: "Pending payment",
  PAID: "Paid",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatusValue, string> = {
  PENDING_VERIFICATION: "Pending verification",
  VERIFIED: "Verified",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export type OrderState = {
  status: OrderStatusValue;
  paymentStatus: PaymentStatusValue;
  paymentMethod: PaymentMethodValue;
};

export type OrderChange = { status?: OrderStatusValue; paymentStatus?: PaymentStatusValue };

export type OrderChangeResult =
  | { ok: true; next: { status: OrderStatusValue; paymentStatus: PaymentStatusValue } }
  | { ok: false; error: string };

/** Checks one admin change against the rules above. Returns the resulting state or a message for the admin. */
export function checkOrderChange(current: OrderState, change: OrderChange): OrderChangeResult {
  const status = change.status ?? current.status;
  const paymentStatus = change.paymentStatus ?? current.paymentStatus;

  if (status === current.status && paymentStatus === current.paymentStatus) {
    return { ok: false, error: "Nothing to change." };
  }

  if (status !== current.status && !ORDER_STATUS_NEXT[current.status].includes(status)) {
    return {
      ok: false,
      error: `An order that is ${ORDER_STATUS_LABELS[current.status].toLowerCase()} cannot be moved to ${ORDER_STATUS_LABELS[status].toLowerCase()}.`,
    };
  }

  if (paymentStatus !== current.paymentStatus && !PAYMENT_STATUS_NEXT[current.paymentStatus].includes(paymentStatus)) {
    return {
      ok: false,
      error: `A payment that is ${PAYMENT_STATUS_LABELS[current.paymentStatus].toLowerCase()} cannot be marked ${PAYMENT_STATUS_LABELS[paymentStatus].toLowerCase()}.`,
    };
  }

  if (paymentStatus === "REFUNDED" && status !== "CANCELLED") {
    return { ok: false, error: "Only a cancelled order can be refunded. Cancel the order first, or in the same save." };
  }

  const prepaid = current.paymentMethod !== "COD";

  if (status === "PAID" && !prepaid) {
    return { ok: false, error: "Cash on delivery orders are paid at the door. Move them to Processing instead." };
  }

  if (prepaid && status !== "PENDING_PAYMENT" && status !== "CANCELLED" && paymentStatus !== "VERIFIED") {
    return { ok: false, error: "Verify the bKash or Nagad payment before moving this order forward." };
  }

  if (status === "DELIVERED" && paymentStatus !== "VERIFIED") {
    return {
      ok: false,
      error: "Mark the payment as verified (for cash on delivery: the cash was collected) when you mark the order delivered.",
    };
  }

  return { ok: true, next: { status, paymentStatus } };
}
