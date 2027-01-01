import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { lineKey, variantKey } from "@/lib/variant-key";

type Tx = Prisma.TransactionClient;
type Line = { hubId: number; productId: number; variantKey: string };
type Reason = "received" | "released" | "returned" | "moved_out" | "moved_in" | "adjusted";

export class StockError extends Error {
  constructor(message: string, public code = 409) { super(message); }
}

/** The only way hub stock changes: never below zero, and always written to the ledger. */
export async function changeStock(tx: Tx, line: Line, delta: number, reason: Reason, actor: string, extra: { note?: string; shipmentId?: number } = {}) {
  const { hubId, productId, variantKey } = line;
  const at = { hubId_productId_variantKey: { hubId, productId, variantKey } };
  if (delta < 0) {
    const res = await tx.hubStock.updateMany({ where: { hubId, productId, variantKey, quantity: { gte: -delta } }, data: { quantity: { increment: delta } } });
    if (res.count === 0) throw new StockError("The hub does not hold that many.");
  } else {
    await tx.hubStock.upsert({ where: at, create: { hubId, productId, variantKey, quantity: delta }, update: { quantity: { increment: delta } } });
  }
  const row = await tx.hubStock.findUniqueOrThrow({ where: at, select: { quantity: true } });
  await tx.hubStockMovement.create({ data: { hubId, productId, variantKey, delta, balance: row.quantity, reason, actor: actor.slice(0, 100), note: extra.note?.slice(0, 200) || null, shipmentId: extra.shipmentId ?? null } });
}

type Item = { productId: number; variantId: number | null; variantKey?: string | null; quantity: number };
/** Same product on two lines counts once, with both quantities. */
export function neededStock(items: Item[]) {
  const need = new Map<string, { productId: number; variantKey: string; quantity: number }>();
  for (const i of items) {
    const options = lineKey(i);
    const key = `${i.productId}:${options}`;
    const row = need.get(key) ?? { productId: i.productId, variantKey: options, quantity: 0 };
    row.quantity += i.quantity;
    need.set(key, row);
  }
  return [...need.values()];
}
export const covers = (stock: { productId: number; variantKey: string; quantity: number }[], items: Item[]) =>
  items.length > 0 && neededStock(items).every((n) => stock.some((s) => s.productId === n.productId && s.variantKey === n.variantKey && s.quantity >= n.quantity));

/**
 * An order that was cancelled or returned puts back what was packed from stock, as long as the parcel is still
 * with us (at a hub or between hubs). Once a courier has it, the goods are counted in again when they come back.
 */
export async function restoreHubStock(tx: Tx, orderId: number, actor: string) {
  const parcels = await tx.shipment.findMany({ where: { orderId, fromStock: true, status: { in: ["at_hub", "to_hub"] } }, select: { id: true, hubId: true, items: { select: { productId: true, variantId: true, variantKey: true, quantity: true } } } });
  for (const p of parcels) {
    const claim = await tx.shipment.updateMany({ where: { id: p.id, fromStock: true }, data: { fromStock: false } });
    if (!claim.count || !p.hubId) continue;
    for (const n of neededStock(p.items)) await changeStock(tx, { hubId: p.hubId, ...n }, n.quantity, "returned", actor, { shipmentId: p.id, note: "Order cancelled before it left" });
  }
}

const id = z.number().int().positive();
const line = { hubId: id, productId: id, variantIds: z.array(id).max(5).default([]), note: z.string().trim().max(200).optional() };
const quantity = z.number().int().min(1, "Enter how many.").max(1_000_000);
export const stockActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("receive"), ...line, quantity }),
  z.object({ action: z.literal("adjust"), ...line, delta: z.number().int().min(-1_000_000).max(1_000_000).refine((n) => n !== 0, "Enter a change, like -2 or 5."), note: z.string().trim().min(3, "Say why the count changes.").max(200) }),
  z.object({ action: z.literal("transfer"), ...line, quantity, toHubId: id }),
]);
export type StockAction = z.infer<typeof stockActionSchema>;

export async function applyStockAction(a: StockAction, actor: string): Promise<{ ok: true } | { error: string; code: number }> {
  try {
    await db.$transaction(async (tx) => {
      const hub = await tx.hub.findUnique({ where: { id: a.hubId } });
      if (!hub) throw new StockError("That hub does not exist.", 404);
      const product = await tx.product.findUnique({ where: { id: a.productId }, select: { variants: { select: { id: true, variantType: true } } } });
      if (!product) throw new StockError("That product does not exist.", 404);
      if (a.action === "receive") {
        // One option of every kind (a colour and a size), so the goods match what shoppers order.
        const chosen = product.variants.filter((v) => a.variantIds.includes(v.id));
        const kinds = new Set(product.variants.map((v) => v.variantType)).size;
        if (chosen.length !== a.variantIds.length || chosen.length !== kinds || new Set(chosen.map((v) => v.variantType)).size !== kinds) throw new StockError("Choose which option it is.", 400);
      }
      const line = { hubId: a.hubId, productId: a.productId, variantKey: variantKey(a.variantIds) };
      if (a.action === "receive") {
        if (!hub.isActive) throw new StockError("This hub is closed.");
        await changeStock(tx, line, a.quantity, "received", actor, { note: a.note });
      } else if (a.action === "adjust") {
        await changeStock(tx, line, a.delta, "adjusted", actor, { note: a.note });
      } else {
        const to = await tx.hub.findFirst({ where: { id: a.toHubId, isActive: true } });
        if (!to || to.id === hub.id) throw new StockError("Choose another open hub.", 400);
        await changeStock(tx, line, -a.quantity, "moved_out", actor, { note: `To ${to.name}${a.note ? `: ${a.note}` : ""}` });
        await changeStock(tx, { ...line, hubId: to.id }, a.quantity, "moved_in", actor, { note: `From ${hub.name}${a.note ? `: ${a.note}` : ""}` });
      }
    });
    return { ok: true };
  } catch (e) {
    if (e instanceof StockError) return { error: e.message, code: e.code };
    console.error("stock action failed", e);
    return { error: "Could not save. Please try again.", code: 500 };
  }
}
