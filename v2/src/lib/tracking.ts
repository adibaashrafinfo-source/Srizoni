export type TrackingData = {
  status: string;
  courier: string | null;
  trackingNumber: string | null;
  eta: string | null;
  events: { status: string; note: string | null; at: string }[];
  placedAt: string;
  updatedAt: string;
};

export const STEPS = [
  { key: "pending", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Packing" },
  { key: "shipped", label: "On the way" },
  { key: "delivered", label: "Delivered" },
] as const;

/** The big line at the top of the tracking card. */
export function headline(d: Pick<TrackingData, "status" | "events">): string {
  const last = d.events.at(-1);
  if (d.status === "shipped") return last?.note && /out for delivery/i.test(last.note) ? "Out for delivery" : "On the way to you";
  return ({ pending: "Order placed", confirmed: "Order confirmed", processing: "Packing your order", delivered: "Delivered", cancelled: "Order cancelled", returned: "Order returned" } as Record<string, string>)[d.status] ?? d.status;
}

/** Every page that shows tracking builds the same payload from an order row. */
export function toTracking(o: { status: string; courier: string | null; trackingNumber: string | null; estimatedDelivery: Date | null; createdAt: Date; updatedAt: Date; events: { status: string; note: string | null; createdAt: Date }[] }): TrackingData {
  return {
    status: o.status, courier: o.courier, trackingNumber: o.trackingNumber, eta: o.estimatedDelivery ? o.estimatedDelivery.toISOString() : null,
    events: o.events.map((e) => ({ status: e.status, note: e.note, at: e.createdAt.toISOString() })), placedAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
  };
}
