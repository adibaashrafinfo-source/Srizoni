import { z } from "zod";

/**
 * Account deletion rules (customers only). The user row stays because orders, order lines and payouts point at it
 * and the shop needs those records; the person is removed from them: name, email, phone and password are replaced,
 * delivery details and wallet numbers on their orders are cleared, and their reviews, cart, reset links and
 * Contact-form messages (by email) are deleted. What stays on an order is items, amounts and dates.
 */
export const OPEN_ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped"] as const;
export const DELETED_NAME = "Deleted customer";
export const DELETED_ADDRESS = "Removed when the customer deleted their account";

/** A unique, unusable address (".invalid" never receives mail) so the real address is free to sign up again. */
export const deletedEmail = (userId: number) => `deleted-${userId}@deleted.invalid`;

export const deleteAccountSchema = z
  .object({
    // Accounts with a password give it; Google/Facebook-only accounts type their email instead.
    password: z.string().max(200).optional(),
    email: z.string().trim().toLowerCase().max(255).optional(),
    confirm: z.literal("DELETE", { errorMap: () => ({ message: "Type DELETE to confirm." }) }),
  })
  .strict();
