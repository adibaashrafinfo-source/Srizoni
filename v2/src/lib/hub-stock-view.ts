import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { keyIds } from "@/lib/variant-key";

export const STOCK_PER = 20;
const product = { select: { title: true, sellerId: true, images: { take: 1, orderBy: { sortOrder: "asc" as const }, select: { imageUrl: true } }, seller: { select: { shopName: true } }, variants: { select: { id: true, variantValue: true } } } };

/** What hubs hold and what came and went, narrowed to one hub and/or one seller. */
export async function stockView({ hubId, sellerId, q, page }: { hubId?: number; sellerId?: number; q?: string; page: number }) {
  const mine: Prisma.ProductWhereInput = { ...(sellerId ? { sellerId } : {}), ...(q ? { title: { contains: q } } : {}) };
  const scope = { ...(hubId ? { hubId } : {}), ...(sellerId || q ? { product: mine } : {}) };
  const where = { ...scope, quantity: { gt: 0 } };
  const [rows, total, moves] = await Promise.all([
    db.hubStock.findMany({ where, orderBy: [{ hubId: "asc" }, { productId: "asc" }], skip: (page - 1) * STOCK_PER, take: STOCK_PER, include: { hub: { select: { name: true } }, product } }),
    db.hubStock.count({ where }),
    db.hubStockMovement.findMany({ where: scope, orderBy: { id: "desc" }, take: 30, include: { hub: { select: { name: true } }, product } }),
  ]);
  const variant = (p: { variants?: { id: number; variantValue: string }[] }, key: string) => keyIds(key).map((id) => p.variants?.find((v) => v.id === id)?.variantValue ?? "removed option").join(", ");
  const line = <T extends (typeof rows)[number] | (typeof moves)[number]>(r: T) => ({ ...r, title: r.product.title, variant: variant(r.product, r.variantKey), shop: r.product.seller?.shopName ?? "Srizoni", image: r.product.images?.[0]?.imageUrl ?? null, hubName: r.hub.name });
  return { rows: rows.map((r) => line(r)), total, moves: moves.map((m) => line(m)) };
}
export type StockRow = Awaited<ReturnType<typeof stockView>>["rows"][number];
export type MoveRow = Awaited<ReturnType<typeof stockView>>["moves"][number];
