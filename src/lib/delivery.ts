import { loadSiteContent } from "@/lib/site";
import { toMinor } from "@/lib/money";

/**
 * Delivery fee rules, shared by the cart page, the checkout page and
 * POST /api/checkout so the three can never disagree.
 *
 *  - Every store ships its own parcel, so a store's fee is the highest
 *    Product.shippingFee among its lines in the cart (one parcel, one fee).
 *  - The order's delivery fee is the sum over stores.
 *  - Optional site rule (site setting delivery.freeOver): when the order,
 *    after any coupon, reaches that amount, delivery is free.
 *
 * The fee is collected by the platform with the order total. It is not part of
 * any vendor's payable (OrderItem.vendorPayable is lineTotal minus commission).
 * All amounts are integer minor units (paisa).
 */

export type ShippingLine = { vendorId: string; shippingFeeMinor: number };

/** Highest shipping fee per store, in the order stores first appear. */
export function feePerStore(lines: ShippingLine[]): Map<string, number> {
  const fees = new Map<string, number>();
  for (const line of lines) {
    fees.set(line.vendorId, Math.max(fees.get(line.vendorId) ?? 0, line.shippingFeeMinor));
  }
  return fees;
}

export function deliveryFeeFor(lines: ShippingLine[], payableBeforeDeliveryMinor: number, freeOverMinor: number | null): number {
  if (freeOverMinor !== null && payableBeforeDeliveryMinor >= freeOverMinor) return 0;
  let sum = 0;
  for (const fee of feePerStore(lines).values()) sum += fee;
  return sum;
}

/** "" or a bad value means the rule is off. */
export function parseFreeOver(value: string | undefined): number | null {
  const text = (value ?? "").trim();
  if (text === "" || !/^\d{1,7}(\.\d{1,2})?$/.test(text)) return null;
  const minor = toMinor(Number(text));
  return minor > 0 ? minor : null;
}

/** The free-delivery threshold from the storefront settings, or null when there is none. */
export async function loadFreeDeliveryOverMinor(): Promise<number | null> {
  const site = await loadSiteContent();
  return parseFreeOver(site.settings["delivery.freeOver"]);
}
