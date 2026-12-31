import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { blockedReason, isDhakaCity, type ParcelStatus } from "@/lib/delivery";

type Tx = Prisma.TransactionClient;

/** One parcel per seller of an order, with that seller's lines on it. Safe to call again. */
export async function createShipments(tx: Tx, orderId: number) {
  const [order, items] = await Promise.all([
    tx.order.findUnique({ where: { id: orderId }, select: { status: true } }),
    tx.orderItem.findMany({ where: { orderId, shipmentId: null }, select: { id: true, sellerId: true } }),
  ]);
  if (!order || items.length === 0) return;
  // Orders from before parcels existed keep the progress their status shows.
  const status: ParcelStatus = order.status === "shipped" ? "dispatched" : order.status === "delivered" || order.status === "returned" ? "delivered" : "pending";
  for (const sellerId of new Set(items.map((i) => i.sellerId))) {
    const parcel = await tx.shipment.upsert({ where: { orderId_sellerId: { orderId, sellerId } }, create: { orderId, sellerId, status }, update: {} });
    await tx.orderItem.updateMany({ where: { id: { in: items.filter((i) => i.sellerId === sellerId).map((i) => i.id) } }, data: { shipmentId: parcel.id } });
  }
}

/** Creates any missing parcels before a delivery page lists them. */
export async function ensureShipments() {
  if (isDemo) return;
  const rows = await db.orderItem.findMany({ where: { shipmentId: null }, select: { orderId: true }, distinct: ["orderId"], take: 200 });
  // Two pages loading at once may both try: the unique (order, seller) pair keeps one, the other is retried next time.
  for (const { orderId } of rows) await db.$transaction((tx) => createShipments(tx, orderId)).catch((e) => console.error("parcel backfill", orderId, e));
}

const hubId = z.number().int().positive();
const courier = z.string().trim().min(2, "Enter the courier name.").max(60);
const tracking = z.string().trim().min(3, "Enter the tracking number.").max(60);
export const parcelActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("to_hub"), hubId }),
  z.object({ action: z.literal("self_ship"), courier, trackingNumber: tracking }),
  z.object({ action: z.literal("receive"), hubId: hubId.optional() }),
  z.object({ action: z.literal("move"), hubId }),
  z.object({ action: z.literal("dispatch"), courier, trackingNumber: z.string().trim().max(60).optional() }),
  z.object({ action: z.literal("tracking"), courier, trackingNumber: z.string().trim().max(60).optional() }),
  z.object({ action: z.literal("delivered") }),
  z.object({ action: z.literal("cash_received") }),
]);
export type ParcelAction = z.infer<typeof parcelActionSchema>;
const SELLER_ACTIONS: ParcelAction["action"][] = ["to_hub", "self_ship", "tracking"];

class Refused extends Error {
  constructor(message: string, public code = 409) { super(message); }
}

const RANK: Record<string, number> = { pending: 0, confirmed: 1, processing: 2, shipped: 3, delivered: 4 };

/** The order follows its parcels (forwards only) and its history gets the note the shopper reads. */
async function syncOrder(tx: Tx, orderId: number, note: string | null) {
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, select: { status: true, shipments: { select: { status: true, courier: true, trackingNumber: true } } } });
  const all = (list: ParcelStatus[]) => order.shipments.every((p) => list.includes(p.status));
  const target = all(["delivered"]) ? "delivered" : all(["dispatched", "delivered"]) ? "shipped" : order.shipments.some((p) => p.status !== "pending") ? "processing" : null;
  const next = target && RANK[target] > RANK[order.status] ? target : order.status;
  const only = order.shipments.length === 1 ? order.shipments[0] : null;
  const res = await tx.order.updateMany({
    where: { id: orderId, status: order.status },
    data: { status: next, updatedAt: new Date(), ...(only?.courier ? { courier: only.courier, trackingNumber: only.trackingNumber } : {}) },
  });
  if (res.count === 0) throw new Refused("This order just changed. Reload and try again.");
  if (note || next !== order.status) await tx.orderEvent.create({ data: { orderId, status: next, note: note?.slice(0, 200) ?? null } });
}

export async function applyParcelAction(id: number, a: ParcelAction, actor: "seller" | "admin", sellerId?: number): Promise<{ ok: true } | { error: string; code: number }> {
  try {
    await db.$transaction(async (tx) => {
      const p = await tx.shipment.findFirst({
        where: { id, ...(sellerId ? { sellerId } : {}) },
        include: { order: { select: { status: true, paymentMethod: true, paymentStatus: true } }, seller: { select: { shopName: true } }, items: { select: { product: { select: { dhakaOnly: true } } } } },
      });
      if (!p) throw new Refused("That parcel does not exist.", 404);
      if (actor === "seller" && (!SELLER_ACTIONS.includes(a.action) || (a.action === "tracking" && p.method !== "seller"))) throw new Refused("Only Srizoni can do that.", 403);

      if (a.action === "cash_received") {
        if (p.method !== "seller" || p.order.paymentMethod !== "cod" || (p.status !== "dispatched" && p.status !== "delivered") || p.order.status === "cancelled") throw new Refused("There is no cash to record on this parcel.");
        const res = await tx.shipment.updateMany({ where: { id, cashReceivedAt: null }, data: { cashReceivedAt: new Date() } });
        if (res.count === 0) throw new Refused("The cash is already recorded.");
        await tx.shipmentEvent.create({ data: { shipmentId: id, status: p.status, actor, note: "Cash received by Srizoni" } });
        return;
      }

      const blocked = blockedReason(p.order);
      if (blocked) throw new Refused(blocked);
      const dhakaOnly = p.items.some((i) => i.product.dhakaOnly);
      const need = (...from: ParcelStatus[]) => { if (!from.includes(p.status)) throw new Refused("This parcel has already moved on. Reload the page."); };
      const openHub = async (hid: number | null | undefined) => {
        const hub = hid ? await tx.hub.findFirst({ where: { id: hid, isActive: true } }) : null;
        if (!hub) throw new Refused("Choose a hub that is open.", 400);
        return hub;
      };
      const shop = p.seller.shopName;
      let data: Prisma.ShipmentUncheckedUpdateManyInput;
      let note: string;

      switch (a.action) {
        case "to_hub": {
          need("pending", "to_hub");
          const hub = await openHub(a.hubId);
          if (dhakaOnly && !isDhakaCity(hub.division, hub.district)) throw new Refused("This parcel has Dhaka-only items: choose a hub in Dhaka.", 400);
          data = { method: "hub", status: "to_hub", hubId: hub.id };
          note = `${shop} is taking the parcel to ${hub.name}`;
          break;
        }
        case "self_ship": {
          need("pending", "to_hub");
          if (dhakaOnly) throw new Refused("Dhaka-only items go through a Dhaka hub.");
          data = { method: "seller", status: "dispatched", hubId: null, courier: a.courier, trackingNumber: a.trackingNumber };
          note = `Parcel from ${shop} handed to ${a.courier}`;
          break;
        }
        case "receive": {
          need("pending", "to_hub");
          const hub = await openHub(a.hubId ?? p.hubId);
          data = { method: "hub", status: "at_hub", hubId: hub.id };
          note = `Parcel from ${shop} arrived at ${hub.name}`;
          break;
        }
        case "move": {
          need("at_hub");
          const hub = await openHub(a.hubId);
          if (hub.id === p.hubId) throw new Refused("The parcel is already at that hub.", 400);
          data = { hubId: hub.id };
          note = `Parcel from ${shop} sent on to ${hub.name}`;
          break;
        }
        case "dispatch": {
          need("at_hub");
          if (dhakaOnly) {
            const hub = await tx.hub.findUnique({ where: { id: p.hubId ?? 0 } });
            if (!hub || !isDhakaCity(hub.division, hub.district)) throw new Refused("Dhaka-only items leave from a Dhaka hub: move the parcel there first.");
          }
          data = { status: "dispatched", courier: a.courier, trackingNumber: a.trackingNumber || null };
          note = `Parcel from ${shop} handed to ${a.courier}`;
          break;
        }
        case "tracking": {
          need("dispatched");
          if (p.method === "seller" && !a.trackingNumber) throw new Refused("Enter the tracking number.", 400);
          data = { courier: a.courier, trackingNumber: a.trackingNumber || null };
          note = `Tracking updated for the parcel from ${shop}`;
          break;
        }
        case "delivered": {
          need("dispatched");
          data = { status: "delivered" };
          note = `Parcel from ${shop} delivered`;
          break;
        }
      }
      // Guarded on what was read, so a double tap or two people at once cannot apply two steps.
      const res = await tx.shipment.updateMany({ where: { id, status: p.status, hubId: p.hubId }, data: { ...data, updatedAt: new Date() } });
      if (res.count === 0) throw new Refused("This parcel just changed. Reload and try again.");
      await tx.shipmentEvent.create({ data: { shipmentId: id, status: (data.status as ParcelStatus) ?? p.status, actor, note: note.slice(0, 200) } });
      await syncOrder(tx, p.orderId, note);
    });
    return { ok: true };
  } catch (e) {
    if (e instanceof Refused) return { error: e.message, code: e.code };
    console.error("parcel action failed", id, e);
    return { error: "Could not save. Please try again.", code: 500 };
  }
}

/** An admin moved the whole order to shipped or delivered by hand: its parcels follow. */
export async function followOrderStatus(tx: Tx, orderId: number, status: string) {
  if (status !== "shipped" && status !== "delivered") return;
  await createShipments(tx, orderId);
  const to: ParcelStatus = status === "shipped" ? "dispatched" : "delivered";
  const from: ParcelStatus[] = status === "shipped" ? ["pending", "to_hub", "at_hub"] : ["pending", "to_hub", "at_hub", "dispatched"];
  const rows = await tx.shipment.findMany({ where: { orderId, status: { in: from } }, select: { id: true } });
  if (!rows.length) return;
  await tx.shipment.updateMany({ where: { id: { in: rows.map((r) => r.id) } }, data: { status: to, updatedAt: new Date() } });
  await tx.shipmentEvent.createMany({ data: rows.map((r) => ({ shipmentId: r.id, status: to, actor: "admin", note: "Set from the order status" })) });
}

/** Everything a delivery card or slip shows about a parcel. */
export const parcelInclude = {
  order: { select: { orderNumber: true, status: true, paymentMethod: true, paymentStatus: true, shippingAddress: true, subtotal: true, totalAmount: true, createdAt: true, shipments: { select: { id: true }, orderBy: { id: "asc" } } } },
  seller: { select: { shopName: true, businessAddress: true } },
  hub: { select: { id: true, name: true, address: true, district: true, phone: true } },
  items: { select: { quantity: true, totalPrice: true, variant: { select: { variantType: true, variantValue: true } }, product: { select: { title: true, dhakaOnly: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } } } },
} satisfies Prisma.ShipmentInclude;
export type ParcelRow = Prisma.ShipmentGetPayload<{ include: typeof parcelInclude }>;

export type HubOption = { id: number; label: string; dhaka: boolean };
export async function hubOptions(): Promise<HubOption[]> {
  const rows = await db.hub.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, district: true, division: true, parent: { select: { name: true } } } });
  return rows.map((h) => ({ id: h.id, label: `${h.name} (${h.parent ? `sub-hub of ${h.parent.name}, ` : ""}${h.district})`, dhaka: isDhakaCity(h.division, h.district) }));
}
