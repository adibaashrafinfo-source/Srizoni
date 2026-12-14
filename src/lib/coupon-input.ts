import { z } from "zod";

/**
 * Admin coupon input (UI-11), shared by POST /api/admin/coupons, PATCH
 * /api/admin/coupons/[id] and the form.
 *
 * Rules that match src/lib/cart.ts discountForSubtotal, which decides at
 * checkout whether a code works:
 *  - codes are stored upper-case (the cart upper-cases what the shopper types);
 *  - PERCENT is 1–100, FIXED is an amount in Taka;
 *  - minSubtotal / maxDiscount / dates / usageLimit are optional;
 *  - dates are whole days in Bangladesh time (UTC+6): a coupon starts at 00:00
 *    on its start date and is valid through 23:59:59 on its end date.
 * Amounts arrive as numbers with at most 2 decimals and are handed to Prisma
 * as fixed 2-decimal strings.
 */

const BD_OFFSET = "+06:00";

const amount = (max: number) =>
  z
    .number({ invalid_type_error: "Enter a number." })
    .positive("Must be more than 0.")
    .max(max, `Must be ${max} or less.`)
    .refine((n) => Math.round(n * 100) / 100 === n, "At most 2 decimal places.");

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-31.");

export const couponInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9_-]{3,32}$/, "3–32 letters, numbers, - or _.")),
    description: z.string().trim().max(120).optional(),
    discountType: z.enum(["PERCENT", "FIXED"]),
    value: amount(10_000_000),
    minSubtotal: amount(10_000_000).optional(),
    maxDiscount: amount(10_000_000).optional(),
    startsOn: day.optional(),
    endsOn: day.optional(),
    usageLimit: z.number().int("Whole number.").min(1, "At least 1.").max(10_000_000).optional(),
    isActive: z.boolean().default(true),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.discountType === "PERCENT" && c.value > 100) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "A percentage is 100 or less." });
    }
    if (c.startsOn && !validDay(c.startsOn)) ctx.addIssue({ code: "custom", path: ["startsOn"], message: "Not a real date." });
    if (c.endsOn && !validDay(c.endsOn)) ctx.addIssue({ code: "custom", path: ["endsOn"], message: "Not a real date." });
    if (c.startsOn && c.endsOn && validDay(c.startsOn) && validDay(c.endsOn) && c.endsOn < c.startsOn) {
      ctx.addIssue({ code: "custom", path: ["endsOn"], message: "Ends before it starts." });
    }
  });

export type CouponInput = z.infer<typeof couponInputSchema>;

function validDay(value: string): boolean {
  const d = new Date(`${value}T00:00:00${BD_OFFSET}`);
  return !Number.isNaN(d.getTime()) && toBdDay(d) === value;
}

/** "2026-12-31" -> the instant that day begins in Bangladesh. */
export function bdDayStart(value: string): Date {
  return new Date(`${value}T00:00:00.000${BD_OFFSET}`);
}

/** "2026-12-31" -> the last instant of that day in Bangladesh. */
export function bdDayEnd(value: string): Date {
  return new Date(`${value}T23:59:59.999${BD_OFFSET}`);
}

/** An instant -> its calendar day in Bangladesh, "YYYY-MM-DD". */
export function toBdDay(date: Date): string {
  return new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const fixed = (n: number) => n.toFixed(2);

/** The Prisma data object for a validated input. */
export function couponData(c: CouponInput) {
  return {
    code: c.code,
    description: c.description ? c.description : null,
    discountType: c.discountType,
    value: fixed(c.value),
    minSubtotal: c.minSubtotal !== undefined ? fixed(c.minSubtotal) : null,
    maxDiscount: c.maxDiscount !== undefined ? fixed(c.maxDiscount) : null,
    startsAt: c.startsOn ? bdDayStart(c.startsOn) : null,
    endsAt: c.endsOn ? bdDayEnd(c.endsOn) : null,
    usageLimit: c.usageLimit ?? null,
    isActive: c.isActive,
  };
}

export type CouponState = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "USED_UP" | "OFF";

export const COUPON_STATE_LABELS: Record<CouponState, string> = {
  ACTIVE: "Active",
  SCHEDULED: "Scheduled",
  EXPIRED: "Expired",
  USED_UP: "Used up",
  OFF: "Off",
};

/** What a shopper would meet today; the same checks discountForSubtotal makes first. */
export function couponState(
  c: { isActive: boolean; startsAt: Date | null; endsAt: Date | null; usageLimit: number | null; usedCount: number },
  now: Date = new Date(),
): CouponState {
  if (!c.isActive) return "OFF";
  if (c.endsAt && now > c.endsAt) return "EXPIRED";
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return "USED_UP";
  if (c.startsAt && now < c.startsAt) return "SCHEDULED";
  return "ACTIVE";
}
