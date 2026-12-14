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
