import type { OrderStatusValue } from "@/lib/order-status";

const RANK: Record<OrderStatusValue, number> = {
  PENDING_PAYMENT: 0,
  PAID: 1,
  PROCESSING: 2,
  SHIPPED: 3,
  DELIVERED: 4,
  CANCELLED: -1,
};

/** Where an order is on its way: placed, (payment), processing, shipped, delivered. */
export function orderSteps(status: OrderStatusValue, prepaid: boolean, paymentVerified: boolean) {
  const rank = RANK[status];
  const paymentConfirmed = paymentVerified || rank >= 1;
  const steps: { label: string; done: boolean }[] = [
    { label: "Order placed", done: true },
    ...(prepaid ? [{ label: "Payment confirmed", done: paymentConfirmed }] : []),
    { label: "Processing", done: rank >= 2 },
    { label: "Shipped", done: rank >= 3 },
    { label: "Delivered", done: rank >= 4 },
  ];
  return { steps, currentIndex: steps.findIndex((s) => !s.done) };
}

/** The horizontal progress tracker: a done step is filled, the current one ringed. */
export default function OrderSteps({ steps, currentIndex }: { steps: { label: string; done: boolean }[]; currentIndex: number }) {
  return (
    <ol className="order-steps">
      {steps.map((step, i) => (
        <li
          key={step.label}
          className={step.done ? "order-steps__step is-done" : i === currentIndex ? "order-steps__step is-current" : "order-steps__step"}
          aria-current={i === currentIndex ? "step" : undefined}
        >
          {step.label}
        </li>
      ))}
    </ol>
  );
}
