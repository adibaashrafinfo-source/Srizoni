/**
 * Sample back-office data for the read-only design preview (no DATABASE_URL).
 *
 * The admin panel opens without a password in this mode so the client can
 * click through the design. Every figure here is invented, nothing is read or
 * written, and the whole thing switches off the moment DATABASE_URL is set
 * (see isDemoMode in ./demo and the guard in src/middleware.ts).
 */

import { demoVendors } from "./demo";

const DAY = 24 * 60 * 60 * 1000;
// Fixed reference so the preview renders the same on every request.
const BASE = Date.UTC(2026, 11, 14);

export const demoPreviewNote =
  "Design preview: sample data only. Sign-in, saving and payouts switch on once the database is connected.";

type VendorStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

const OWNERS = ["Rafiq Ahmed", "Sharmin Akter", "Mahfuz Hasan", "Tania Islam", "Imran Hossain"];
const STATUSES: VendorStatus[] = ["APPROVED", "APPROVED", "APPROVED", "PENDING", "APPROVED"];

export const demoAdminVendors = demoVendors.map((v, i) => ({
  id: v.id,
  storeName: v.storeName,
  storeSlug: v.storeSlug,
  owner: OWNERS[i],
  email: `${v.storeSlug.replace(/-/g, ".")}@example.com`,
  phone: `0171${String(1000000 + i * 137531).slice(0, 7)}`,
  products: [8, 4, 6, 3, 5][i],
  status: STATUSES[i],
  commissionPct: [null, 8, null, 10, null][i] as number | null,
  createdAt: new Date(BASE - (30 - i * 5) * DAY),
}));

type OrderStatus = "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
type PayStatus = "PENDING_VERIFICATION" | "VERIFIED" | "FAILED" | "PENDING";

const ORDER_ROWS: [OrderStatus, PayStatus, string, string, number, number][] = [
  ["DELIVERED", "VERIFIED", "COD", "Nusrat Jahan", 3, 454000],
  ["SHIPPED", "VERIFIED", "bKash", "Tanvir Rahman", 2, 289000],
  ["PROCESSING", "VERIFIED", "COD", "Farzana Yasmin", 1, 165000],
  ["PENDING_PAYMENT", "PENDING_VERIFICATION", "bKash", "Sabbir Hossain", 2, 372000],
  ["PAID", "VERIFIED", "Nagad", "Mim Chowdhury", 4, 612000],
  ["DELIVERED", "VERIFIED", "COD", "Rahim Uddin", 1, 99000],
  ["CANCELLED", "FAILED", "bKash", "Shuvo Das", 1, 145000],
  ["DELIVERED", "VERIFIED", "Nagad", "Lamia Sultana", 2, 238000],
];

export const demoAdminOrders = ORDER_ROWS.map(([status, paymentStatus, method, name, items, totalMinor], i) => ({
  id: `demo-order-${i + 1}`,
  ref: `SRZ-${String(2401 + i)}`,
  status,
  paymentStatus,
  paymentMethod: method,
  customer: name,
  phone: `0181${String(2000000 + i * 91357).slice(0, 7)}`,
  items,
  totalMinor,
  createdAt: new Date(BASE - i * 0.7 * DAY),
}));

export const demoPayoutBatches = [
  { id: "demo-payout-1", vendor: "Dhaka Gadget House", amountMinor: 1842000, items: 14, status: "PAID", reference: "BKASH-77A21C", paidAt: new Date(BASE - 4 * DAY) },
  { id: "demo-payout-2", vendor: "Rongdhonu Fashion", amountMinor: 926500, items: 9, status: "PAID", reference: "NAGAD-4412D9", paidAt: new Date(BASE - 9 * DAY) },
  { id: "demo-payout-3", vendor: "Ghor Sajano Home", amountMinor: 512000, items: 5, status: "PENDING", reference: null, paidAt: null },
];

export const demoOutstanding = [
  { vendor: "Dhaka Gadget House", status: "APPROVED", items: 6, amountMinor: 784000 },
  { vendor: "Glow Care BD", status: "APPROVED", items: 4, amountMinor: 231000 },
  { vendor: "Active Life Store", status: "APPROVED", items: 3, amountMinor: 318500 },
];

export const demoSales = Array.from({ length: 14 }, (_, i) => {
  const date = new Date(BASE - (13 - i) * DAY);
  // A gentle upward trend with a weekend bump; deterministic.
  const wave = 1 + 0.35 * Math.sin(i * 0.9);
  return { date, totalMinor: Math.round((520000 + i * 38000) * wave) };
});

export const demoDashboard = {
  gmvMinor: demoSales.reduce((s, p) => s + p.totalMinor, 0) * 3,
  ordersToday: 18,
  activeVendors: demoAdminVendors.filter((v) => v.status === "APPROVED").length,
  pendingVendors: demoAdminVendors.filter((v) => v.status === "PENDING").length,
  pendingPayoutMinor: 512000,
  unbatchedMinor: demoOutstanding.reduce((s, o) => s + o.amountMinor, 0),
};

// ---------------------------------------------------------------------------
// Vendor preview: one sample store, "Dhaka Gadget House".
// ---------------------------------------------------------------------------

export const demoVendorStore = { name: "Dhaka Gadget House", slug: "dhaka-gadget-house", commissionPct: 10 };

type OrderState = "PENDING_PAYMENT" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";

const VENDOR_LINES: [string, string, number, number, OrderState, string, boolean][] = [
  // [ref, product, qty, unit price (taka), status, payment, paid out]
  ["SRZ-2401", "Wireless Earbuds Pro with Charging Case", 1, 2290, "PROCESSING", "bKash / Verified", false],
  ["SRZ-2398", "Smart Watch with AMOLED Display", 1, 3950, "DELIVERED", "COD / Verified", false],
  ["SRZ-2395", "65W GaN Fast Charger (3 Port)", 2, 1890, "SHIPPED", "Nagad / Verified", false],
  ["SRZ-2391", "Power Bank 20000mAh", 1, 2100, "DELIVERED", "bKash / Verified", true],
  ["SRZ-2388", "USB-C to Lightning Cable 2m", 3, 390, "PAID", "bKash / Verified", false],
  ["SRZ-2384", "Bluetooth Party Speaker 20W", 1, 2450, "CANCELLED", "COD / Failed", false],
  ["SRZ-2380", "Tempered Glass Screen Protector", 4, 250, "DELIVERED", "COD / Verified", true],
];

export const demoVendorItems = VENDOR_LINES.map(([ref, product, qty, unit, status, payment, paidOut], i) => {
  const lineMinor = qty * unit * 100;
  const commissionMinor = Math.round((lineMinor * demoVendorStore.commissionPct) / 100);
  return {
    ref,
    product,
    qty,
    lineMinor,
    commissionMinor,
    payableMinor: lineMinor - commissionMinor,
    status,
    payment,
    paidOut,
    createdAt: new Date(BASE - i * 0.8 * DAY),
  };
});

export const demoVendorPayouts = [
  { id: "vp-1", amountMinor: 1842000, items: 14, method: "bKash", status: "PAID", reference: "BKASH-77A21C", paidAt: new Date(BASE - 4 * DAY), createdAt: new Date(BASE - 5 * DAY) },
  { id: "vp-2", amountMinor: 1210500, items: 9, method: "Bank transfer", status: "PAID", reference: "BANK-5521-DBL", paidAt: new Date(BASE - 19 * DAY), createdAt: new Date(BASE - 20 * DAY) },
  { id: "vp-3", amountMinor: 784000, items: 6, method: null as string | null, status: "PENDING", reference: null as string | null, paidAt: null as Date | null, createdAt: new Date(BASE - 1 * DAY) },
];

// ---------------------------------------------------------------------------
// Admin preview: reviews, coupons and reports.
// ---------------------------------------------------------------------------

export const demoAdminReviews = [
  { id: "r1", product: "Wireless Earbuds Pro with Charging Case", customer: "Rahim", rating: 5, comment: "Good quality for the price. Delivery was quick.", hidden: false, createdAt: new Date(BASE - 1 * DAY) },
  { id: "r2", product: "Cotton Panjabi Slim Fit", customer: "Nusrat", rating: 4, comment: "Exactly as shown in the pictures.", hidden: false, createdAt: new Date(BASE - 2 * DAY) },
  { id: "r3", product: "Smart Watch with AMOLED Display", customer: "Tanvir", rating: 1, comment: "Wrong colour sent and rude call from the seller.", hidden: true, createdAt: new Date(BASE - 3 * DAY) },
  { id: "r4", product: "Yoga Mat 6mm Anti-Slip", customer: "Farzana", rating: 5, comment: null as string | null, hidden: false, createdAt: new Date(BASE - 5 * DAY) },
  { id: "r5", product: "Electric Kettle 1.8L", customer: "Sabbir", rating: 2, comment: "Handle feels loose after a week.", hidden: false, createdAt: new Date(BASE - 6 * DAY) },
];

export const demoAdminCoupons = [
  { code: "WELCOME10", discount: "10% off", minSpendMinor: 50000, uses: 142, limit: 500, runs: "2026-12-01 to 2026-12-31", state: "ACTIVE" },
  { code: "EID200", discount: "৳200 off", minSpendMinor: 200000, uses: 0, limit: 200, runs: "2027-03-10 to 2027-03-20", state: "SCHEDULED" },
  { code: "FREESHIP", discount: "Free delivery", minSpendMinor: 100000, uses: 87, limit: 100, runs: "2026-11-01 to 2026-11-30", state: "EXPIRED" },
];

const STATUS_COUNTS: [OrderState, number][] = [
  ["DELIVERED", 212],
  ["SHIPPED", 38],
  ["PROCESSING", 27],
  ["PAID", 19],
  ["PENDING_PAYMENT", 31],
  ["CANCELLED", 14],
];

export const demoReport = {
  salesMinor: 1264500000 / 10,
  orders: 327,
  commissionMinor: 1264500000 / 100,
  deliveryMinor: 1962000,
  discountMinor: 845000,
  byStatus: STATUS_COUNTS,
  byMethod: [
    ["bKash", 148],
    ["Cash on delivery", 121],
    ["Nagad", 58],
  ] as [string, number][],
  topStores: [
    { name: "Dhaka Gadget House", salesMinor: 5120000, orders: 118 },
    { name: "Rongdhonu Fashion", salesMinor: 3480000, orders: 92 },
    { name: "Ghor Sajano Home", salesMinor: 2655000, orders: 64 },
    { name: "Active Life Store", salesMinor: 1690000, orders: 41 },
    { name: "Glow Care BD", salesMinor: 1135000, orders: 12 },
  ],
};

export const demoAdminMessages = [
  { id: "m1", name: "Rahim Uddin", email: "rahim@example.com", phone: "01712345678", message: "My order has not arrived after 6 days. Order SRZ-2401. Can you check with the courier?", handled: false, createdAt: new Date(BASE - 0.2 * DAY) },
  { id: "m2", name: "Nusrat Jahan", email: "nusrat@example.com", phone: null as string | null, message: "Do you deliver to Sylhet? And is cash on delivery available there?", handled: false, createdAt: new Date(BASE - 1 * DAY) },
  { id: "m3", name: "Tanvir Ahmed", email: "tanvir@example.com", phone: "01812345678", message: "I want to open a store. How long does approval take?", handled: true, createdAt: new Date(BASE - 4 * DAY) },
];
