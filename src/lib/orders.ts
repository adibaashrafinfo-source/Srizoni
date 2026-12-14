import type { Prisma } from "@prisma/client";

/**
 * Puts a cancelled order's goods back on sale: product stock, option stock and
 * the coupon use. Call it inside the same transaction that sets the order to
 * CANCELLED, and only after that update succeeded for this caller (the update is
 * conditional on the status that was read, so two cancels cannot both restore).
 */
export async function restoreOrderStock(
  tx: Prisma.TransactionClient,
  order: {
    couponId: string | null;
    items: { productId: string; variantId: string | null; quantity: number }[];
  },
) {
  for (const item of order.items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
    if (item.variantId) {
      // updateMany: the option may have been deleted since the sale.
      await tx.productVariant.updateMany({
        where: { id: item.variantId },
        data: { stock: { increment: item.quantity } },
      });
    }
  }
  if (order.couponId) {
    await tx.coupon.updateMany({
      where: { id: order.couponId, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
  }
}
