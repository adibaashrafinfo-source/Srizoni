export type TrackingData = {
  status: string;
  courier: string | null;
  trackingNumber: string | null;
  eta: string | null;
  events: { status: string; note: string | null; at: string }[];
  placedAt: string;
  updatedAt: string;
  /** Present when an order travels as several parcels (one per seller). */
  parcels?: { shop: string; status: string; hub: string | null; courier: string | null; trackingNumber: string | null }[];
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

type ParcelInfo = { status: string; courier: string | null; trackingNumber: string | null; seller: { shopName: string }; hub: { name: string } | null };

/** What to read with an order so the parcels can be listed. */
export const trackingParcels = { orderBy: { id: "asc" }, select: { status: true, courier: true, trackingNumber: true, seller: { select: { shopName: true } }, hub: { select: { name: true } } } } as const;

/** Every page that shows tracking builds the same payload from an order row. */
export function toTracking(o: { status: string; courier: string | null; trackingNumber: string | null; estimatedDelivery: Date | null; createdAt: Date; updatedAt: Date; events: { status: string; note: string | null; createdAt: Date }[]; shipments?: ParcelInfo[] }): TrackingData {
  return {
    status: o.status, courier: o.courier, trackingNumber: o.trackingNumber, eta: o.estimatedDelivery ? o.estimatedDelivery.toISOString() : null,
    events: o.events.map((e) => ({ status: e.status, note: e.note, at: e.createdAt.toISOString() })), placedAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(),
    ...(o.shipments && o.shipments.length > 1 ? { parcels: o.shipments.map((p) => ({ shop: p.seller.shopName, status: p.status, hub: p.hub?.name ?? null, courier: p.courier, trackingNumber: p.trackingNumber })) } : {}),
  };
}

// Dates are formatted by hand in Bangladesh time (UTC+6, no daylight saving) instead of Intl: the server's Node and
// the visitor's browser format "en-GB" slightly differently, which made React report a hydration mismatch.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dhaka = (iso: string) => new Date(new Date(iso).getTime() + 6 * 3_600_000);
const pad = (n: number) => String(n).padStart(2, "0");
/** "Wed 23 Dec" */
export const dhakaDay = (iso: string) => { const d = dhaka(iso); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
/** "23 Dec, 14:30" */
export const dhakaTime = (iso: string) => { const d = dhaka(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
