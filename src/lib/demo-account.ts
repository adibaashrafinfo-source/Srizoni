/**
 * Sample customer account for the read-only design preview (no DATABASE_URL).
 * Every name, number and order is invented. Nothing is read or written, and the
 * preview switches off the moment DATABASE_URL is set (see src/middleware.ts).
 */

import { demoProductBySlug } from "./demo";
import type { OrderStatusValue } from "./order-status";

const DAY = 24 * 60 * 60 * 1000;
const BASE = Date.UTC(2026, 11, 14);

export const demoCustomer = {
  name: "Nusrat Jahan",
  email: "nusrat.jahan@example.com",
  phone: "01712345678",
};

/** Sample saved addresses for the preview. Invented. */
export const demoAddresses = [
  { id: "da1", label: "Home", name: demoCustomer.name, phone: demoCustomer.phone, address: "House 14, Road 5, Dhanmondi, Dhaka 1209", isDefault: true },
  { id: "da2", label: "Office", name: demoCustomer.name, phone: demoCustomer.phone, address: "Level 6, Plot 22, Gulshan Avenue, Dhaka 1212", isDefault: false },
];

type Method = "COD" | "BKASH" | "NAGAD";
type Pay = "PENDING_VERIFICATION" | "VERIFIED" | "FAILED" | "REFUNDED";

type Row = {
  id: string;
  daysAgo: number;
  status: OrderStatusValue;
  method: Method;
  pay: Pay;
  deliveryMinor: number;
  discountMinor: number;
  lines: [slug: string, qty: number][];
  needsDetails?: boolean;
};

const ROWS: Row[] = [
  { id: "demo-1", daysAgo: 1, status: "PENDING_PAYMENT", method: "BKASH", pay: "PENDING_VERIFICATION", deliveryMinor: 6000, discountMinor: 0, lines: [["wireless-earbuds-pro-with-charging-case", 1]], needsDetails: true },
  { id: "demo-2", daysAgo: 3, status: "SHIPPED", method: "COD", pay: "PENDING_VERIFICATION", deliveryMinor: 6000, discountMinor: 20000, lines: [["cotton-panjabi-slim-fit", 2], ["leather-belt-handmade", 1]] },
  { id: "demo-3", daysAgo: 9, status: "DELIVERED", method: "NAGAD", pay: "VERIFIED", deliveryMinor: 0, discountMinor: 0, lines: [["yoga-mat-6mm-anti-slip", 1], ["insulated-water-bottle-1l", 1]] },
  { id: "demo-4", daysAgo: 21, status: "CANCELLED", method: "BKASH", pay: "REFUNDED", deliveryMinor: 6000, discountMinor: 0, lines: [["electric-kettle-1-8l", 1]] },
];

export type DemoOrder = ReturnType<typeof build>;

function build(row: Row) {
  const items = row.lines.map(([slug, qty]) => {
    const product = demoProductBySlug(slug)!;
    const unitMinor = Math.round(product.price * 100);
    return { slug, title: product.title, store: product.vendor.storeName, qty, unitMinor, lineMinor: unitMinor * qty };
  });
  const subtotalMinor = items.reduce((s, i) => s + i.lineMinor, 0);
  return {
    id: row.id,
    ref: row.id.replace("demo-", "SRZ-240"),
    createdAt: new Date(BASE - row.daysAgo * DAY),
    status: row.status,
    paymentMethod: row.method,
    paymentStatus: row.pay,
    needsDetails: row.needsDetails === true,
    items,
    itemCount: items.reduce((s, i) => s + i.qty, 0),
    subtotalMinor,
    deliveryMinor: row.deliveryMinor,
    discountMinor: row.discountMinor,
    totalMinor: subtotalMinor + row.deliveryMinor - row.discountMinor,
    shippingName: demoCustomer.name,
    shippingPhone: demoCustomer.phone,
    shippingAddress: "House 12, Road 5, Dhanmondi, Dhaka 1205",
  };
}

export const demoCustomerOrders: DemoOrder[] = ROWS.map(build);

export function demoCustomerOrder(id: string): DemoOrder | undefined {
  return demoCustomerOrders.find((o) => o.id === id);
}
