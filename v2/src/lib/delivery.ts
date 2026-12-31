/** Delivery rules shared by pages, forms and APIs. No database here, so browser code can import it. */
import { DIVISIONS } from "@/lib/address";

export type ParcelStatus = "pending" | "to_hub" | "at_hub" | "dispatched" | "delivered";
export type ParcelMethod = "hub" | "seller" | null;

export const PARCEL_LABEL: Record<ParcelStatus, string> = {
  pending: "Waiting to be sent",
  to_hub: "On the way to the hub",
  at_hub: "At the hub",
  dispatched: "With the courier",
  delivered: "Delivered",
};

// The other districts of Dhaka division. Addresses hold a free-text "district or area", so "inside Dhaka city" means
// the Dhaka division with none of these written in it.
const OUTSIDE_CITY = ["faridpur", "gazipur", "gopalganj", "kishoreganj", "madaripur", "manikganj", "munshiganj", "narayanganj", "narsingdi", "rajbari", "shariatpur", "tangail"];
export function isDhakaCity(division: string, district: string): boolean {
  const d = district.toLowerCase();
  return division === DIVISIONS[0] && !OUTSIDE_CITY.some((x) => d.includes(x));
}

/** Why a parcel cannot move yet, or null when it can. */
export function blockedReason(o: { status: string; paymentMethod: string; paymentStatus: string }): string | null {
  if (o.status === "cancelled" || o.status === "returned") return `This order is ${o.status}.`;
  if (o.paymentMethod !== "cod" && o.paymentStatus !== "paid") return "Waiting for Srizoni to confirm the payment.";
  return null;
}

/**
 * What the courier collects for one parcel of a cash-on-delivery order: the parcel's own items; the order's delivery
 * fee and discount go on its first parcel (lowest id), so the parcels always add up to the order total.
 */
export function parcelAmount(order: { totalAmount: unknown; subtotal: unknown }, items: { totalPrice: unknown }[], isFirst: boolean): number {
  const goods = items.reduce((n, i) => n + Math.round(Number(i.totalPrice) * 100), 0);
  const extra = isFirst ? Math.round(Number(order.totalAmount) * 100) - Math.round(Number(order.subtotal) * 100) : 0;
  return Math.max(0, goods + extra) / 100;
}
