import { z } from "zod";
import { prisma } from "@/lib/prisma";

/**
 * Customer reviews (UI-12).
 *
 *  - Only a customer who has RECEIVED the product (an order containing it with
 *    status DELIVERED) can review it, once. Posting again edits that review.
 *  - A review shows at once. An admin can hide it (Review.isHidden); a hidden
 *    review is left out of the product page, the star average and the count.
 *  - Shoppers see the reviewer as "Rahim K." rather than a full name.
 */

export const REVIEW_COMMENT_MAX = 1000;

export const reviewInputSchema = z
  .object({
    productId: z.string().min(1),
    rating: z.number({ invalid_type_error: "Choose 1 to 5 stars." }).int("Choose 1 to 5 stars.").min(1, "Choose 1 to 5 stars.").max(5, "Choose 1 to 5 stars."),
    comment: z
      .string()
      .trim()
      .max(REVIEW_COMMENT_MAX, `Keep it under ${REVIEW_COMMENT_MAX} characters.`)
      .optional()
      .transform((v) => (v ? v : undefined)),
  })
  .strict();

/** Reviews a shopper may see and that count towards ratings. */
export const visibleReviewWhere = { isHidden: false } as const;

/** "Rahim Khan" -> "Rahim K."; a single name stays as it is. */
export function publicReviewerName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Customer";
  if (parts.length === 1) return parts[0];
  const last = Array.from(parts[parts.length - 1])[0]?.toUpperCase() ?? "";
  return `${parts[0]} ${last}.`;
}

/** True when this customer has a delivered order containing the product. */
export async function hasReceivedProduct(customerId: string, productId: string): Promise<boolean> {
  const item = await prisma.orderItem.findFirst({
    where: { productId, order: { customerId, status: "DELIVERED" } },
    select: { id: true },
  });
  return item !== null;
}
