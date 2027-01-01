import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { blockedReason, isDhakaCity, parcelAmount, type ParcelStatus } from "@/lib/delivery";
import { StockError, changeStock, covers, neededStock } from "@/lib/hub-stock";
import { notifyOrder } from "@/lib/sms";
import { CourierRefused, CourierUnknown, bookWithCourier, courierName, courierStatusOf, localPhone, readyCouriers, type CourierId } from "@/lib/courier";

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
  z.object({ action: z.literal("from_stock"), hubId: hubId.optional() }),
  z.object({ action: z.literal("book"), provider: z.enum(["steadfast", "pathao", "redx"]), weightKg: z.number().min(0.1).max(100).default(0.5), areaId: z.number().int().positive().optional(), areaName: z.string().trim().max(120).optional() }),
  z.object({ action: z.literal("refresh") }),
  z.object({ action: z.literal("clear_booking") }),
]);
export type ParcelAction = z.infer<typeof parcelActionSchema>;
const SELLER_ACTIONS: ParcelAction["action"][] = ["to_hub", "self_ship", "tracking"];
// What the staff of a hub may do, and only with parcels of their own hub. "Delivered" and cash stay with admins.
const HUB_ACTIONS: ParcelAction["action"][] = ["receive", "move", "dispatch", "tracking", "from_stock", "book", "refresh", "clear_booking"];
export type Who = { role: "seller"; sellerId: number } | { role: "admin" } | { role: "hub"; hubId: number };

type Held = { status: string; hubId: number | null; method: string | null };
/** Throws unless this person may do this to this parcel. */
function allow(who: Who, action: ParcelAction["action"], p: Held) {
  const no = () => { throw new Refused("Only Srizoni can do that.", 403); };
  if (who.role === "seller") { if (!SELLER_ACTIONS.includes(action) || (action === "tracking" && p.method !== "seller")) no(); return; }
  if (who.role === "admin") return;
  if (!HUB_ACTIONS.includes(action)) no();
  // A parcel not at any hub yet can be received at the counter or packed from stock; anything else must be ours.
  const unclaimed = (action === "receive" || action === "from_stock") && p.hubId === null && p.status === "pending";
  if (!unclaimed && p.hubId !== who.hubId) throw new Refused("This parcel belongs to another hub.", 403);
}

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

type Result = { ok: true; message?: string } | { error: string; code: number };

export async function applyParcelAction(id: number, a: ParcelAction, who: Who, name: string = who.role): Promise<Result> {
  if (a.action === "book") return bookParcel(id, a, who, name);
  if (a.action === "refresh") return refreshCourier(id, who);
  const actor = who.role;
  let tell: { kind: "dispatched" | "delivered"; orderId: number; courier?: string | null; trackingNumber?: string | null } | null = null;
  try {
    await db.$transaction(async (tx) => {
      const p = await tx.shipment.findFirst({
        where: { id, ...(who.role === "seller" ? { sellerId: who.sellerId } : {}) },
        include: { order: { select: { status: true, paymentMethod: true, paymentStatus: true } }, seller: { select: { shopName: true } }, items: { select: { productId: true, variantId: true, variantKey: true, quantity: true, product: { select: { dhakaOnly: true } } } } },
      });
      if (!p) throw new Refused("That parcel does not exist.", 404);
      allow(who, a.action, p);

      if (a.action === "clear_booking") {
        const res = await tx.shipment.updateMany({ where: { id, status: "at_hub", bookingStartedAt: { not: null } }, data: { bookingStartedAt: null, courierProvider: null, courierStatus: null } });
        if (res.count === 0) throw new Refused("There is no unfinished booking on this parcel.");
        await tx.shipmentEvent.create({ data: { shipmentId: id, status: p.status, actor, note: "Unfinished courier booking cleared" } });
        return;
      }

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
          if (who.role === "hub" && p.hubId !== null && p.hubId !== who.hubId) throw new Refused("This parcel is expected at another hub.", 403);
          const hub = await openHub(who.role === "hub" ? who.hubId : a.hubId ?? p.hubId);
          data = { method: "hub", status: "at_hub", hubId: hub.id };
          note = `Parcel from ${shop} arrived at ${hub.name}`;
          break;
        }
        case "move": {
          need("at_hub");
          if (p.bookingStartedAt) throw new Refused("A courier booking is unfinished. Check it before moving the parcel.");
          const hub = await openHub(a.hubId);
          if (hub.id === p.hubId) throw new Refused("The parcel is already at that hub.", 400);
          // Hub staff send it off and the other hub counts it in; an admin records that it is already there.
          data = who.role === "hub" ? { hubId: hub.id, status: "to_hub" } : { hubId: hub.id };
          note = `Parcel from ${shop} sent on to ${hub.name}`;
          break;
        }
        case "dispatch": {
          need("at_hub");
          if (dhakaOnly) {
            const hub = await tx.hub.findUnique({ where: { id: p.hubId ?? 0 } });
            if (!hub || !isDhakaCity(hub.division, hub.district)) throw new Refused("Dhaka-only items leave from a Dhaka hub: move the parcel there first.");
          }
          data = { status: "dispatched", courier: a.courier, trackingNumber: a.trackingNumber || null, courierProvider: null, courierRef: null, courierStatus: null, courierCheckedAt: null, bookingStartedAt: null };
          note = `Parcel from ${shop} handed to ${a.courier}`;
          break;
        }
        case "tracking": {
          need("dispatched");
          if (p.method === "seller" && !a.trackingNumber) throw new Refused("Enter the tracking number.", 400);
          // Typing over an API booking ends the link to it: the status button would ask about the wrong parcel.
          data = { courier: a.courier, trackingNumber: a.trackingNumber || null, ...(a.courier !== p.courier || (a.trackingNumber || null) !== p.trackingNumber ? { courierProvider: null, courierRef: null, courierStatus: null, courierCheckedAt: null } : {}) };
          note = `Tracking updated for the parcel from ${shop}`;
          break;
        }
        case "from_stock": {
          need("pending");
          const hub = await openHub(who.role === "hub" ? who.hubId : a.hubId);
          if (dhakaOnly && !isDhakaCity(hub.division, hub.district)) throw new Refused("This parcel has Dhaka-only items: pack it at a Dhaka hub.", 400);
          for (const n of neededStock(p.items)) await changeStock(tx, { hubId: hub.id, ...n }, -n.quantity, "released", name, { shipmentId: id });
          data = { method: "hub", status: "at_hub", hubId: hub.id, fromStock: true };
          note = `Parcel from ${shop} packed at ${hub.name}`;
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
      if (data.status === "dispatched") tell = { kind: "dispatched", orderId: p.orderId, courier: data.courier as string, trackingNumber: data.trackingNumber as string | null };
      if (data.status === "delivered") tell = { kind: "delivered", orderId: p.orderId };
    });
    const sms = tell as { kind: "dispatched" | "delivered"; orderId: number; courier?: string | null; trackingNumber?: string | null } | null;
    if (sms) notifyOrder(sms.kind, sms.orderId, sms);
    return { ok: true };
  } catch (e) {
    if (e instanceof Refused || e instanceof StockError) return { error: e.message, code: e.code };
    console.error("parcel action failed", id, e);
    return { error: "Could not save. Please try again.", code: 500 };
  }
}

/** The parcel with what a courier needs to know. */
async function forCourier(id: number) {
  return db.shipment.findUnique({
    where: { id },
    include: {
      order: { select: { id: true, orderNumber: true, status: true, paymentMethod: true, paymentStatus: true, shippingAddress: true, subtotal: true, totalAmount: true, shipments: { select: { id: true }, orderBy: { id: "asc" } } } },
      seller: { select: { shopName: true } },
      hub: { select: { division: true, district: true } },
      items: { select: { quantity: true, totalPrice: true, product: { select: { title: true, dhakaOnly: true } } } },
    },
  });
}

/**
 * Books a parcel at a hub through a courier's API. The parcel is claimed first, so two people (or a double tap)
 * cannot book it twice. The courier is called outside any database transaction.
 */
async function bookParcel(id: number, a: Extract<ParcelAction, { action: "book" }>, who: Who, name: string): Promise<Result> {
  const p = await forCourier(id);
  if (!p) return { error: "That parcel does not exist.", code: 404 };
  try { allow(who, "book", p); } catch (e) { return { error: (e as Refused).message, code: (e as Refused).code }; }
  if (!readyCouriers().some((c) => c.id === a.provider)) return { error: `${courierName(a.provider)} is not set up yet.`, code: 400 };
  const blocked = blockedReason(p.order);
  if (blocked) return { error: blocked, code: 409 };
  if (p.status !== "at_hub") return { error: "Only a parcel at a hub can be booked. Reload the page.", code: 409 };
  if (p.items.some((i) => i.product.dhakaOnly) && !(p.hub && isDhakaCity(p.hub.division, p.hub.district))) return { error: "Dhaka-only items leave from a Dhaka hub: move the parcel there first.", code: 409 };
  const claim = await db.shipment.updateMany({ where: { id, status: "at_hub", hubId: p.hubId, bookingStartedAt: null }, data: { bookingStartedAt: new Date(), courierProvider: a.provider, courierStatus: "Booking…" } });
  if (claim.count === 0) return { error: "This parcel is already being booked. If the last try got no answer, check the courier's panel first.", code: 409 };

  const at = (p.order.shippingAddress ?? {}) as { fullName?: string; phone?: string; address?: string; district?: string; division?: string };
  const amount = parcelAmount(p.order, p.items, p.order.shipments[0]?.id === p.id);
  const label = courierName(a.provider);
  let booked;
  try {
    booked = await bookWithCourier(a.provider as CourierId, {
      invoice: `${p.order.orderNumber}-P${p.id}`, name: at.fullName ?? "", phone: localPhone(at.phone ?? ""), address: [at.address, at.district, at.division].filter(Boolean).join(", "),
      cod: p.order.paymentMethod === "cod" ? amount : 0, value: amount, quantity: p.items.reduce((n, i) => n + i.quantity, 0), description: p.items.map((i) => `${i.quantity} x ${i.product.title}`).join(", "),
      weightKg: a.weightKg, areaId: a.areaId, areaName: a.areaName,
    });
  } catch (e) {
    if (e instanceof CourierRefused) {
      await db.shipment.updateMany({ where: { id, status: "at_hub" }, data: { bookingStartedAt: null, courierProvider: null, courierStatus: null } });
      return { error: `${label}: ${e.message}`, code: 400 };
    }
    if (!(e instanceof CourierUnknown)) console.error("courier booking", id, e);
    await db.shipment.updateMany({ where: { id, status: "at_hub" }, data: { courierStatus: "No answer: check the courier's panel" } });
    return { error: `${e instanceof CourierUnknown ? e.message : "Something went wrong."} Check ${label}'s panel for ${p.order.orderNumber}-P${p.id} before trying again.`, code: 502 };
  }
  // The courier has it now: write that down first, whatever else happens.
  await db.$transaction([
    db.shipment.update({ where: { id }, data: { status: "dispatched", courier: label, trackingNumber: booked.tracking, courierProvider: a.provider, courierRef: booked.ref, courierStatus: booked.status, courierCheckedAt: new Date(), bookingStartedAt: null, updatedAt: new Date() } }),
    db.shipmentEvent.create({ data: { shipmentId: id, status: "dispatched", actor: who.role, note: `Booked with ${label} by ${name}, ${booked.tracking}`.slice(0, 200) } }),
  ]);
  await db.$transaction((tx) => syncOrder(tx, p.order.id, `Parcel from ${p.seller.shopName} handed to ${label}`)).catch((e) => console.error("order sync after booking", id, e));
  notifyOrder("dispatched", p.order.id, { courier: label, trackingNumber: booked.tracking });
  return { ok: true, message: `Booked with ${label}: ${booked.tracking}` };
}

/** Asks the courier where the parcel is. It never marks it delivered: an admin does that. */
async function refreshCourier(id: number, who: Who): Promise<Result> {
  const p = await db.shipment.findUnique({ where: { id }, select: { status: true, hubId: true, method: true, courierProvider: true, courierRef: true } });
  if (!p) return { error: "That parcel does not exist.", code: 404 };
  try { allow(who, "refresh", p); } catch (e) { return { error: (e as Refused).message, code: (e as Refused).code }; }
  if (!p.courierProvider || !p.courierRef) return { error: "This parcel was not booked through a courier's API.", code: 409 };
  try {
    const status = await courierStatusOf(p.courierProvider as CourierId, p.courierRef);
    await db.shipment.update({ where: { id }, data: { courierStatus: status, courierCheckedAt: new Date() } });
    return { ok: true, message: `Courier says: ${status}` };
  } catch (e) {
    return { error: e instanceof CourierRefused || e instanceof CourierUnknown ? e.message : "Could not ask the courier.", code: 502 };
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
  items: { select: { productId: true, variantId: true, variantKey: true, options: true, quantity: true, totalPrice: true, variant: { select: { variantType: true, variantValue: true } }, product: { select: { title: true, dhakaOnly: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } } } },
} satisfies Prisma.ShipmentInclude;
export type ParcelRow = Prisma.ShipmentGetPayload<{ include: typeof parcelInclude }>;

export type HubOption = { id: number; label: string; dhaka: boolean };

/** For each waiting parcel, the hubs whose stock covers all of it. */
export async function stockFor(parcels: ParcelRow[]): Promise<Map<number, number[]>> {
  const waiting = parcels.filter((p) => p.status === "pending");
  const ids = [...new Set(waiting.flatMap((p) => p.items.map((i) => i.productId)))];
  if (!ids.length) return new Map();
  const rows = await db.hubStock.findMany({ where: { productId: { in: ids }, quantity: { gt: 0 } }, select: { hubId: true, productId: true, variantKey: true, quantity: true, hub: { select: { isActive: true, division: true, district: true } } } });
  return new Map(waiting.map((p) => {
    const dhakaOnly = p.items.some((i) => i.product.dhakaOnly);
    const hubs = [...new Set(rows.filter((r) => r.hub.isActive && (!dhakaOnly || isDhakaCity(r.hub.division, r.hub.district))).map((r) => r.hubId))];
    return [p.id, hubs.filter((h) => covers(rows.filter((r) => r.hubId === h), p.items))];
  }));
}
export async function hubOptions(): Promise<HubOption[]> {
  const rows = await db.hub.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, district: true, division: true, parent: { select: { name: true } } } });
  return rows.map((h) => ({ id: h.id, label: `${h.name} (${h.parent ? `sub-hub of ${h.parent.name}, ` : ""}${h.district})`, dhaka: isDhakaCity(h.division, h.district) }));
}
