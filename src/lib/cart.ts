import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { toMinor } from "@/lib/money";
import { deliveryFeeFor, feePerStore, type ShippingLine } from "@/lib/delivery";
import type { DiscountType } from "@prisma/client";
import {
  isDemoMode,
  DEMO_CART_COOKIE,
  demoProductById,
  parseDemoCart,
  type DemoCartLine,
} from "@/lib/demo";

/**
 * Cookie-backed cart. The browser stores only the cart id; quantities,
 * prices and the applied coupon all live in MySQL.
 */

export const CART_COOKIE = "cartId";
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const cartCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: CART_COOKIE_MAX_AGE,
  secure: process.env.NODE_ENV === "production",
};

export const cartInclude = {
  coupon: true,
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      variant: true,
      product: {
        include: {
          vendor: { select: { id: true, storeName: true, storeSlug: true, status: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
        },
      },
    },
  },
} as const;

export type CartWithItems = NonNullable<
  Awaited<ReturnType<typeof findCartById>>
>;

export function findCartById(cartId: string) {
  return prisma.cart.findUnique({ where: { id: cartId }, include: cartInclude });
}

/**
 * Preview mode (no DATABASE_URL): builds a cart-shaped object from the demo
 * cookie so summariseCart() and the cart/checkout pages work unchanged.
 */
export function demoCartFromLines(lines: DemoCartLine[]): CartWithItems | null {
  if (lines.length === 0) return null;
  const now = new Date();
  const items = lines.flatMap((line) => {
    const product = demoProductById(line.productId);
    if (!product) return [];
    return [
      {
        id: `demo-line-${product.id}`,
        cartId: "demo",
        productId: product.id,
        quantity: Math.min(line.quantity, product.stock),
        createdAt: now,
        // Preview vendors are all approved; the status check in summariseCart needs it.
        product: { ...product, vendor: { ...product.vendor, status: "APPROVED" }, images: product.images.slice(0, 1) },
      },
    ];
  });
  return {
    id: "demo",
    couponId: null,
    coupon: null,
    createdAt: now,
    updatedAt: now,
    items,
  } as unknown as CartWithItems;
}

/** Reads the cart named by the cookie. Never creates one. */
export async function getCart(): Promise<CartWithItems | null> {
  if (isDemoMode) {
    return demoCartFromLines(parseDemoCart(cookies().get(DEMO_CART_COOKIE)?.value));
  }
  const cartId = cookies().get(CART_COOKIE)?.value;
  if (!cartId) return null;
  return findCartById(cartId);
}

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------

export type CartLine = {
  itemId: string;
  productId: string;
  /** Set when the product has options; the line is one option of the product. */
  variantId: string | null;
  variantLabel: string | null;
  slug: string;
  title: string;
  imageUrl: string | null;
  quantity: number;
  /** Stock of the chosen option, or of the product when it has no options. */
  stock: number;
  unitPriceMinor: number;
  compareAtMinor: number | null;
  lineTotalMinor: number;
};

export type VendorGroup = {
  vendorId: string;
  storeName: string;
  storeSlug: string;
  lines: CartLine[];
  subtotalMinor: number;
  /** This store's delivery fee: the highest shipping fee among its lines (see src/lib/delivery.ts). */
  shippingFeeMinor: number;
};

export type CartTotals = {
  groups: VendorGroup[];
  itemCount: number;
  subtotalMinor: number;
  discountMinor: number;
  deliveryFeeMinor: number;
  /** The site's free-delivery threshold, when one is set. */
  freeOverMinor: number | null;
  /** True when stores charge delivery but the free-delivery rule waived it. */
  deliveryWaived: boolean;
  totalMinor: number;
  couponCode: string | null;
};

/**
 * Groups a cart by vendor (layout-spec.md section 4: "Ships from: <Store>"
 * with its own subtotal) and totals it in minor units.
 */
export function summariseCart(
  cart: CartWithItems | null,
  opts: { freeOverMinor?: number | null } = {},
): CartTotals {
  const groups = new Map<string, VendorGroup>();
  const shippingLines: ShippingLine[] = [];
  let subtotalMinor = 0;
  let itemCount = 0;

  for (const item of cart?.items ?? []) {
    const p = item.product;
    // Only approved vendors sell (CLAUDE.md): a line from a suspended store drops out.
    if (!p.isActive || p.vendor.status !== "APPROVED") continue;
    const variant = item.variant ?? null;

    const unitPriceMinor = toMinor(p.price);
    const lineTotalMinor = unitPriceMinor * item.quantity;
    const rawCompare = p.compareAtPrice === null ? null : toMinor(p.compareAtPrice);

    subtotalMinor += lineTotalMinor;
    itemCount += item.quantity;
    shippingLines.push({ vendorId: p.vendorId, shippingFeeMinor: toMinor(p.shippingFee) });

    const group = groups.get(p.vendorId) ?? {
      vendorId: p.vendorId,
      storeName: p.vendor.storeName,
      storeSlug: p.vendor.storeSlug,
      lines: [],
      subtotalMinor: 0,
      shippingFeeMinor: 0,
    };
    group.lines.push({
      itemId: item.id,
      productId: p.id,
      variantId: variant?.id ?? null,
      variantLabel: variant && p.variantOptionName ? `${p.variantOptionName}: ${variant.value}` : null,
      slug: p.slug,
      title: p.title,
      imageUrl: p.images[0]?.url ?? null,
      quantity: item.quantity,
      stock: variant ? variant.stock : p.stock,
      unitPriceMinor,
      compareAtMinor: rawCompare !== null && rawCompare > unitPriceMinor ? rawCompare : null,
      lineTotalMinor,
    });
    group.subtotalMinor += lineTotalMinor;
    groups.set(p.vendorId, group);
  }

  const discountMinor = cart?.coupon
    ? discountForSubtotal(cart.coupon, subtotalMinor).discountMinor
    : 0;

  // Same rule as /api/checkout (src/lib/delivery.ts): one fee per store, summed,
  // free when the order after coupon reaches the site's free-delivery amount.
  const freeOverMinor = opts.freeOverMinor ?? null;
  const storeFees = feePerStore(shippingLines);
  for (const group of groups.values()) group.shippingFeeMinor = storeFees.get(group.vendorId) ?? 0;
  const deliveryFeeMinor = deliveryFeeFor(shippingLines, subtotalMinor - discountMinor, freeOverMinor);
  const chargedBeforeRule = [...storeFees.values()].reduce((n, fee) => n + fee, 0);

  return {
    groups: [...groups.values()],
    itemCount,
    subtotalMinor,
    discountMinor,
    deliveryFeeMinor,
    freeOverMinor,
    deliveryWaived: chargedBeforeRule > 0 && deliveryFeeMinor === 0,
    totalMinor: subtotalMinor - discountMinor + deliveryFeeMinor,
    couponCode: discountMinor > 0 ? cart?.coupon?.code ?? null : null,
  };
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

export type CouponLike = {
  discountType: DiscountType;
  value: unknown;
  minSubtotal: unknown | null;
  maxDiscount: unknown | null;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
};

export type CouponCheck =
  | { ok: true; discountMinor: number }
  | { ok: false; reason: string; discountMinor: 0 };

/**
 * Validates a coupon against a subtotal and works out the discount, all in
 * integer minor units. Capped at the subtotal so an order can never go
 * negative. The discount is platform-funded: it never reduces a line item's
 * commission snapshot or vendorPayable.
 */
export function discountForSubtotal(
  coupon: CouponLike,
  subtotalMinor: number,
  now: Date = new Date()
): CouponCheck {
  if (!coupon.isActive) return { ok: false, reason: "This code is no longer active.", discountMinor: 0 };
  if (coupon.startsAt && now < coupon.startsAt)
    return { ok: false, reason: "This code is not active yet.", discountMinor: 0 };
  if (coupon.endsAt && now > coupon.endsAt)
    return { ok: false, reason: "This code has expired.", discountMinor: 0 };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, reason: "This code has been fully redeemed.", discountMinor: 0 };

  if (coupon.minSubtotal !== null && coupon.minSubtotal !== undefined) {
    const min = toMinor(coupon.minSubtotal);
    if (subtotalMinor < min)
      return {
        ok: false,
        reason: `Spend at least ৳${(min / 100).toFixed(0)} to use this code.`,
        discountMinor: 0,
      };
  }

  let discountMinor =
    coupon.discountType === "PERCENT"
      ? Math.round((subtotalMinor * Number(coupon.value)) / 100)
      : toMinor(coupon.value);

  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    discountMinor = Math.min(discountMinor, toMinor(coupon.maxDiscount));
  }
  discountMinor = Math.max(0, Math.min(discountMinor, subtotalMinor));

  if (discountMinor === 0)
    return { ok: false, reason: "This code gives no discount on this order.", discountMinor: 0 };

  return { ok: true, discountMinor };
}
