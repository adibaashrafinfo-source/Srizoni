import { BD_REVIEWERS } from "../../../prisma/data/catalog";
import { demoCategoriesAll, demoProducts, demoSellers } from "./data";

/**
 * A stand-in for the Prisma client in design-preview mode: read methods answer from sample rows so the
 * account, seller and admin pages render with data; anything that would write throws (and src/middleware.ts
 * already refuses the matching API calls). `where` is honoured only for simple top-level fields.
 */
type Row = Record<string, unknown>;
const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

function matches(row: Row, where: Row | undefined): boolean {
  if (!where) return true;
  for (const [k, v] of Object.entries(where)) {
    if (k === "OR") { if (!(v as Row[]).some((w) => matches(row, w))) return false; continue; }
    if (k === "AND") { if (!(v as Row[]).every((w) => matches(row, w))) return false; continue; }
    if (k === "NOT") continue;
    const cell = row[k];
    if (v === null || typeof v !== "object" || v instanceof Date) { if (cell !== v) return false; continue; }
    const o = v as Row;
    if (!("contains" in o || "equals" in o || "in" in o || "notIn" in o || "not" in o || "gte" in o || "lte" in o || "gt" in o || "lt" in o)) {
      // Relation filter: applied only when the sample row carries every field it names (e.g. order.status on an
      // order line); otherwise ignored, so pages keep showing sample data.
      const nested = cell && typeof cell === "object" && !Array.isArray(cell) ? (cell as Row) : null;
      if (nested && Object.keys(o).every((key) => key === "OR" || key === "AND" || key in nested) && !matches(nested, o)) return false;
      continue;
    }
    if ("contains" in o && !String(cell ?? "").toLowerCase().includes(String(o.contains).toLowerCase())) return false;
    if ("equals" in o && cell !== o.equals) return false;
    if ("in" in o && !(o.in as unknown[]).includes(cell)) return false;
    if ("notIn" in o && (o.notIn as unknown[]).includes(cell)) return false;
    if ("not" in o && cell === o.not) return false;
    if ("gte" in o && !((cell as number | Date) >= (o.gte as number | Date))) return false;
    if ("lte" in o && !((cell as number | Date) <= (o.lte as number | Date))) return false;
  }
  return true;
}

const customer = { id: 1, name: "Demo Shopper", email: "shopper@preview.srizoni", phone: "01712345678", passwordHash: "x", role: "customer", createdAt: ago(60), sessionVersion: 0 };
export const demoCustomer = { id: 1, name: customer.name, email: customer.email, role: "customer" };
export const demoAdmin = { id: 7, name: "Preview Admin", email: "admin@preview.srizoni", role: "admin" };

const addr = { fullName: "Demo Shopper", phone: "01712345678", division: "Dhaka", district: "Dhanmondi", address: "House 12, Road 5, Dhanmondi" };
const P = demoProducts();
const line = (id: number, pIdx: number, qty: number, sellerId = P[pIdx].sellerId) => ({ id, productId: P[pIdx].id, sellerId, quantity: qty, unitPrice: P[pIdx].price, totalPrice: P[pIdx].price * qty, commissionRate: 3, payoutId: null, product: { id: P[pIdx].id, title: P[pIdx].title, slug: P[pIdx].slug, images: [{ imageUrl: P[pIdx].image }] }, returns: [] as { rma: string; status: string; quantity: number }[] });
const STEP_ORDER = ["pending", "confirmed", "processing", "shipped", "delivered"];
function order(id: number, num: string, days: number, status: string, method: string, pay: string, items: ReturnType<typeof line>[], ref?: string): Row {
  const subtotal = items.reduce((n, i) => n + i.totalPrice, 0);
  const shippingFee = subtotal >= 1500 ? 0 : 60;
  return { id, orderNumber: num, userId: 1, subtotal, shippingFee, taxAmount: 0, discountAmount: 0, totalAmount: subtotal + shippingFee, paymentMethod: method, paymentStatus: pay, shippingAddress: addr, paymentSender: ref ? "01812345678" : null, paymentReference: ref ?? null, status, courier: null as string | null, trackingNumber: null as string | null, estimatedDelivery: null as Date | null, createdAt: ago(days), updatedAt: ago(Math.max(0, days - 1)), items, events: STEP_ORDER.slice(0, Math.max(1, STEP_ORDER.indexOf(status) + 1)).map((st, n) => ({ status: st, note: null as string | null, createdAt: new Date(Date.now() - days * DAY + n * 9 * 3_600_000) })), user: { name: customer.name, email: customer.email, phone: customer.phone } };
}
const orders: Row[] = [
  order(1, "SRZ-PV1001", 5, "delivered", "cod", "paid", [line(1, 0, 1), line(2, 5, 2)]),
  order(2, "SRZ-PV1002", 4, "shipped", "bkash", "paid", [line(3, 1, 1)], "8N7A6D5CPV"),
  order(3, "SRZ-PV1003", 2, "processing", "nagad", "pending", [line(4, 2, 1), line(5, 7, 1)], "NGD4X9PV21"),
  order(4, "SRZ-PV1004", 0, "pending", "cod", "pending", [line(6, 3, 1)]),
];

// Live tracking for the shipped order, and a return the shopper already started on the delivered one.
{
  const shipped = orders.find((o) => o.orderNumber === "SRZ-PV1002") as Row & { events: Row[] };
  shipped.courier = "Pathao Courier"; shipped.trackingNumber = "PTH-48291037"; shipped.estimatedDelivery = new Date(Date.now() + DAY);
  shipped.events = [...shipped.events, { status: "shipped", note: "Picked up by Pathao Courier", createdAt: new Date(Date.now() - 20 * 3_600_000) }, { status: "shipped", note: "Arrived at the Dhaka sorting hub", createdAt: new Date(Date.now() - 6 * 3_600_000) }];
  const delivered = orders.find((o) => o.orderNumber === "SRZ-PV1001") as Row & { items: { id: number; returns: { rma: string; status: string; quantity: number }[] }[] };
  delivered.items[1].returns = [{ rma: "RMA-DEMO101", status: "approved", quantity: 1 }];
}

// Seller 1's sales over the last 30 days, for the seller dashboard and analytics.
const sellerItems = Array.from({ length: 22 }, (_, i) => {
  const p = P.filter((x) => x.sellerId === 1)[i % 7];
  const day = (i * 7) % 29;
  const status = day > 8 ? "delivered" : day > 4 ? "shipped" : i % 2 ? "processing" : "pending";
  return { id: 100 + i, sellerId: 1, quantity: 1 + (i % 3), totalPrice: p.price * (1 + (i % 3)), commissionRate: 3, payoutId: null, product: { id: p.id, title: p.title, images: [{ imageUrl: p.image }] }, variant: null, order: { orderNumber: `SRZ-PV${2000 + i}`, createdAt: ago(day), status, paymentMethod: i % 3 ? "cod" : "bkash", paymentStatus: i % 3 ? "pending" : "paid", shippingAddress: addr } };
});

const users: Row[] = [
  customer,
  ...demoSellers().map((s, i) => ({ id: 2 + i, name: s.ownerName, email: s.email, phone: `0171${1000000 + i * 1111}`, role: "seller", createdAt: ago(80 - i), passwordHash: "x" })),
  { id: 7, name: demoAdmin.name, email: demoAdmin.email, phone: null, role: "admin", createdAt: ago(120), passwordHash: "x" },
  ...BD_REVIEWERS.slice(0, 12).map((n, i) => ({ id: 8 + i, name: n, email: `${n.toLowerCase()}${i}@customer.preview`, phone: `01${3 + (i % 7)}${String(1000000 + i * 31337).slice(0, 8)}`, role: "customer", createdAt: ago(50 - i * 3), passwordHash: "x" })),
].map((u) => ({ ...u, _count: { orders: u.id === 1 ? orders.length : (Number(u.id) * 3) % 5 } }));

const sellers: Row[] = [
  ...demoSellers().map((s, i) => ({ id: s.id, userId: 2 + i, shopName: s.shopName, shopSlug: s.slug, status: "approved", commissionRate: 3, totalSales: 12000 * (i + 1), rating: s.rating, businessCategory: "Marketplace", businessAddress: "Dhaka, Bangladesh", description: null, createdAt: ago(80 - i), user: { name: s.ownerName, email: s.email, phone: null }, _count: { products: P.filter((p) => p.sellerId === s.id).length } })),
  { id: 6, userId: 99, shopName: "New Wave Traders", shopSlug: "new-wave-traders", status: "pending", commissionRate: 3, totalSales: 0, rating: null, businessCategory: "Fashion", businessAddress: "Chattogram", description: "Wholesale fashion", createdAt: ago(1), user: { name: "Sabbir Hasan", email: "sabbir@preview.srizoni", phone: "01911223344" }, _count: { products: 0 } },
];

const allCats = demoCategoriesAll();
const categories: Row[] = allCats.map((c, i) => ({ parent: c.parentId ? { name: allCats.find((x) => x.id === c.parentId)!.name, slug: allCats.find((x) => x.id === c.parentId)!.slug } : null, id: c.id, name: c.name, slug: c.slug, icon: c.icon, parentId: c.parentId, sortOrder: c.parentId ? i % 3 : i, isActive: true, _count: { products: P.filter((p) => p.categoryId === c.id).length } }));
const promos: Row[] = [
  { id: 1, code: "WELCOME10", discountType: "percentage", discountValue: 10, minOrderAmount: 0, maxUses: 1000, usedCount: 42, expiresAt: null, isActive: true, source: null },
  { id: 2, code: "SRIZONI20", discountType: "percentage", discountValue: 20, minOrderAmount: 2000, maxUses: 500, usedCount: 11, expiresAt: null, isActive: true, source: null },
  { id: 3, code: "FREESHIP", discountType: "fixed", discountValue: 60, minOrderAmount: 0, maxUses: 1000, usedCount: 87, expiresAt: null, isActive: true, source: null },
];

const addresses: Row[] = [
  { id: 1, userId: 1, label: "Home", ...addr, isDefault: true },
  { id: 2, userId: 1, label: "Office", fullName: "Demo Shopper", phone: "01712345678", division: "Dhaka", district: "Motijheel", address: "Level 4, 22 Motijheel C/A", isDefault: false },
];

const returnRows: Row[] = [{
  id: 1, rma: "RMA-DEMO101", userId: 1, sellerId: 1, quantity: 1, reason: "damaged", resolution: "refund", details: "One of the two arrived with a cracked lid.", status: "approved", returnRequired: true, refundAmount: 450, sellerNote: "Sorry about that. Please send it back and we will refund you.", adminNote: null, returnCourier: null, returnTracking: null, refundReference: null, createdAt: ago(1), updatedAt: ago(0),
  seller: { shopName: "Dhaka Gadget House" }, user: { name: customer.name, email: customer.email },
  orderItem: { quantity: 2, payoutId: null, product: { title: P[5].title, slug: P[5].slug, images: [{ imageUrl: P[5].image }] }, order: { orderNumber: "SRZ-PV1001", paymentMethod: "cod" } },
  events: [{ status: "requested", actor: "customer", note: "One of the two arrived with a cracked lid.", createdAt: ago(1) }, { status: "approved", actor: "seller", note: "Sorry about that. Please send it back and we will refund you.", createdAt: new Date(Date.now() - 6 * 3_600_000) }],
}];

// Sample hubs and parcels, so the delivery pages have something to show in the preview. Nothing here is real.
const hubBase = { phone: null, isActive: true, createdAt: ago(20), staff: [] as Row[] };
const hubs: Row[] = [
  { id: 1, name: "Dhaka Central Hub (sample)", parentId: null, parent: null, division: "Dhaka", district: "Tejgaon", address: "Sample address, Tejgaon", _count: { children: 1 }, ...hubBase, staff: [{ id: 20, name: "Demo Hub Staff", email: "hub@preview.srizoni", phone: null }] },
  { id: 2, name: "Uttara Sub-hub (sample)", parentId: 1, parent: { name: "Dhaka Central Hub (sample)" }, division: "Dhaka", district: "Uttara", address: "Sample address, Uttara", _count: { children: 0 }, ...hubBase },
  { id: 3, name: "Bogura Hub (sample)", parentId: null, parent: null, division: "Rajshahi", district: "Bogura", address: "Sample address, Bogura", _count: { children: 0 }, ...hubBase },
];
function parcel(id: number, num: string, sellerId: number, pick: number, qty: number, days: number, status: string, extra: Row = {}): Row {
  const mine = P.filter((p) => p.sellerId === sellerId);
  const p = mine[pick % mine.length];
  const total = p.price * qty;
  const fee = total >= 1500 ? 0 : 60;
  const { paymentMethod = "cod", paymentStatus = "pending", hubId = null, ...rest } = extra;
  const hub = hubs.find((h) => h.id === hubId) ?? null;
  const shop = sellers.find((s) => s.id === sellerId)!;
  return {
    id, orderId: id, sellerId, method: null, status, hubId, hub, courier: null, trackingNumber: null, cashReceivedAt: null,
    fromStock: false, courierProvider: null, courierRef: null, courierStatus: null, courierCheckedAt: null, bookingStartedAt: null,
    order: { orderNumber: num, status: status === "delivered" ? "delivered" : status === "dispatched" ? "shipped" : status === "pending" ? "pending" : "processing", paymentMethod, paymentStatus, shippingAddress: addr, subtotal: total, totalAmount: total + fee, createdAt: ago(days), shipments: [{ id }] },
    seller: { shopName: shop.shopName, businessAddress: shop.businessAddress },
    items: [{ productId: p.id, variantId: null, variantKey: "", options: null, quantity: qty, totalPrice: total, variant: null, product: { title: p.title, dhakaOnly: false, images: [{ imageUrl: p.image }] } }],
    ...rest,
  };
}
const shipments: Row[] = [
  parcel(1, "SRZ-PV1004", 1, 0, 1, 0, "pending"),
  parcel(2, "SRZ-PV1005", 1, 1, 2, 1, "to_hub", { method: "hub", hubId: 2, paymentMethod: "bkash", paymentStatus: "paid" }),
  parcel(3, "SRZ-PV1006", 1, 2, 1, 2, "dispatched", { method: "seller", courier: "Steadfast", trackingNumber: "SF-7781203" }),
  parcel(4, "SRZ-PV1001", 1, 3, 1, 5, "delivered", { method: "hub", hubId: 1, courier: "Pathao Courier", trackingNumber: "PTH-48110022" }),
  parcel(5, "SRZ-PV1007", 2, 0, 1, 1, "at_hub", { method: "hub", hubId: 3 }),
  parcel(6, "SRZ-PV1003", 2, 1, 1, 2, "pending", { paymentMethod: "nagad" }),
  parcel(8, "SRZ-PV1008", 1, 4, 1, 1, "at_hub", { method: "hub", hubId: 1 }),
  parcel(9, "SRZ-PV1009", 2, 2, 1, 0, "to_hub", { method: "hub", hubId: 1, paymentMethod: "bkash", paymentStatus: "paid" }),
  parcel(7, "SRZ-PV1002", 3, 0, 1, 4, "dispatched", { method: "hub", hubId: 1, courier: "Pathao Courier", trackingNumber: "PTH-48291037", paymentMethod: "bkash", paymentStatus: "paid" }),
];

// Sample goods kept at a hub, their ledger, and the text message log.
function stockLine(id: number, hubId: number, sellerId: number, pick: number, quantity: number): Row {
  const mine = P.filter((p) => p.sellerId === sellerId);
  const p = mine[pick % mine.length];
  const shop = sellers.find((s) => s.id === sellerId)!;
  const variants: Row[] = [];
  return { id, hubId, productId: p.id, variantKey: "", quantity, updatedAt: ago(1), hub: { name: hubs.find((h) => h.id === hubId)!.name, isActive: true, division: "Dhaka", district: "Tejgaon" }, product: { title: p.title, sellerId, images: [{ imageUrl: p.image }], seller: { shopName: shop.shopName }, variants } };
}
// The first line covers the waiting parcel SRZ-PV1004, so "Pack from stock" has something to show.
const hubStock: Row[] = [stockLine(1, 1, 1, 0, 12), stockLine(2, 1, 1, 2, 5), stockLine(3, 1, 2, 0, 8), stockLine(4, 3, 2, 1, 3)];
const hubStockMovement: Row[] = hubStock.map((s, i) => ({ ...s, id: 10 - i, delta: s.quantity, balance: s.quantity, reason: "received", actor: "Demo Hub Staff", note: null, shipmentId: null, createdAt: ago(2 + i) }));
const smsLog: Row[] = [
  { id: 2, phone: "8801712345678", message: "Srizoni: your order SRZ-PV1002 is with Pathao Courier, tracking PTH-48291037.", kind: "dispatched", status: "skipped", error: "Sample message, nothing was sent", orderId: 2, createdAt: ago(1) },
  { id: 1, phone: "8801712345678", message: "Srizoni: we received your order SRZ-PV1002, total Tk 1450. Track it in My account.", kind: "placed", status: "skipped", error: "Sample message, nothing was sent", orderId: 2, createdAt: ago(4) },
];

const tables: Record<string, Row[]> = { hubStock, hubStockMovement, smsLog, hub: hubs, shipment: shipments, returnRequest: returnRows, address: addresses, user: users, order: orders, orderItem: sellerItems as Row[], seller: sellers, category: categories, promoCode: promos };

function sum(rows: Row[], field: string) { return rows.reduce((n, r) => n + Number(r[field] ?? 0), 0); }

function read(model: string, method: string, args: Row = {}): unknown {
  let rows = (tables[model] ?? []).filter((r) => matches(r, args.where as Row | undefined));
  if (model === "product") rows = (P.map((p) => ({ ...p, stockQuantity: p.stock, isActive: true, isFeatured: p.featured, sku: `SRZ-${1000 + p.seq}`, sellerId: p.sellerId, images: p.images.map((imageUrl) => ({ imageUrl })), seller: { shopName: p.seller.shopName }, variants: p.variants.map((v) => ({ id: v.id, variantType: v.type, variantValue: v.value, priceAdjustment: v.priceAdjustment, stockQuantity: v.stock })), specs: p.specs.map((x, i) => ({ specKey: x.key, specValue: x.value, sortOrder: i })) })) as unknown as Row[]).filter((r) => matches(r, args.where as Row | undefined));
  // orderBy on plain top-level fields ({ soldCount: "desc" } or a list of them); relation orderings are ignored.
  const order = (Array.isArray(args.orderBy) ? args.orderBy : args.orderBy ? [args.orderBy] : []) as Row[];
  if (order.length) rows = [...rows].sort((x, y) => { for (const o of order) { const [k, dir] = Object.entries(o)[0] ?? []; if (typeof dir !== "string") continue; const a = x[k] as number | string | Date, b = y[k] as number | string | Date; if (a === b) continue; const r = a > b ? 1 : -1; return dir === "desc" ? -r : r; } return 0; });
  switch (method) {
    case "count": return rows.length;
    case "findMany": { const skip = Number(args.skip ?? 0); const take = args.take === undefined ? undefined : Number(args.take); return rows.slice(skip, take === undefined ? undefined : skip + take); }
    case "findFirst": case "findUnique": case "findFirstOrThrow": case "findUniqueOrThrow": return rows[0] ?? null;
    case "aggregate": return { _sum: { totalAmount: sum(rows, "totalAmount"), totalPrice: sum(rows, "totalPrice") }, _avg: {}, _count: rows.length };
    case "groupBy": return [];
    default: throw new Error("Design preview: saving is switched off.");
  }
}

const model = (name: string) => new Proxy({}, { get: (_t, method: string) => async (args?: Row) => read(name, method, args) });

export const demoDb = new Proxy({}, {
  get: (_t, prop: string) => {
    if (prop === "$transaction") return () => { throw new Error("Design preview: saving is switched off."); };
    if (prop === "then" || typeof prop === "symbol") return undefined;
    if (prop.startsWith("$")) return async () => undefined;
    return model(prop);
  },
}) as never;
