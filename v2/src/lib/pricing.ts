import type { Prisma } from "@prisma/client";

export const FREE_SHIPPING_OVER = 1500;
export const SHIPPING_FEE = 60;

export function shippingFor(subtotal: number, freeShipping = false): number {
  return freeShipping || subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
}

type Promo = Prisma.PromoCodeGetPayload<object>;

export type PromoResult = { ok: true; discount: number; code: string; freeShipping: boolean } | { ok: false; error: string };

/** Validates a promo against a subtotal. Pure so the cart preview and the order route agree. */
export function applyPromo(promo: Promo | null, subtotal: number, now = new Date()): PromoResult {
  if (!promo || !promo.isActive) return { ok: false, error: "Invalid promo code" };
  if (promo.expiresAt && promo.expiresAt < now) return { ok: false, error: "This promo code has expired" };
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { ok: false, error: "This promo code is fully used" };
  const min = Number(promo.minOrderAmount);
  if (subtotal < min) return { ok: false, error: `Spend ৳${min.toLocaleString("en-IN")} or more to use this code` };
  if (promo.discountType === "free_shipping") return { ok: true, discount: 0, code: promo.code, freeShipping: true };
  const value = Number(promo.discountValue);
  const raw = promo.discountType === "percentage" ? (subtotal * value) / 100 : value;
  return { ok: true, discount: Math.round(Math.min(raw, subtotal) * 100) / 100, code: promo.code, freeShipping: false };
}
