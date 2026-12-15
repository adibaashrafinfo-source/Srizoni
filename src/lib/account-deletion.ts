import { z } from "zod";
import type { OrderStatus } from "@prisma/client";

/**
 * Account deletion rules (customers only).
 *
 * The account row is not removed: orders, order items, payouts and courier bookings
 * point at it, and the shop and its stores need those records for accounts and
 * disputes. Instead the person is taken out of them: name, email, phone and password
 * are replaced, delivery details on their orders are cleared, and their reviews,
 * saved delivery addresses, Contact-form messages sent from their email and password-reset links are deleted. What stays on an order is the amounts, items and dates.
 */

/** Orders still moving. An account with any of these cannot be deleted yet. */
export const OPEN_ORDER_STATUSES: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED"];

export const DELETED_NAME = "Deleted customer";
export const DELETED_ADDRESS = "Removed when the customer deleted their account";

/** A unique, unusable address (".invalid" can never receive mail), so the real one is free to sign up again. */
export function deletedEmail(userId: string): string {
  return `deleted-${userId}@deleted.invalid`;
}

export const deleteAccountSchema = z
  .object({
    password: z.string().min(1, "Enter your password.").max(200),
    confirm: z.literal("DELETE", { errorMap: () => ({ message: "Type DELETE to confirm." }) }),
  })
  .strict();
