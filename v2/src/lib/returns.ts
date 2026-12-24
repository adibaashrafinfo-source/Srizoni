import { randomInt } from "crypto";

/**
 * Returns work the way big multi-vendor marketplaces do: the shopper asks, the SELLER decides, the shopper ships the item
 * back, the seller confirms it arrived, and the marketplace pays the refund. If the seller says no, the shopper can
 * escalate and Srizoni decides. Items are returnable for RETURN_WINDOW_DAYS after delivery.
 */
export const RETURN_WINDOW_DAYS = 7;

export type ReturnStatusKey = "requested" | "approved" | "rejected" | "escalated" | "shipped_back" | "received" | "refunded" | "closed";
export const OPEN_RETURN_STATUSES: ReturnStatusKey[] = ["requested", "approved", "escalated", "shipped_back", "received"];
/** Statuses that still use up the quantity of an item (only a closed request frees it again). */
export const HOLDING_STATUSES: ReturnStatusKey[] = ["requested", "approved", "rejected", "escalated", "shipped_back", "received", "refunded"];

export const REASONS = [
  { key: "damaged", label: "Arrived damaged", hint: "Broken, cracked or crushed in transit" },
  { key: "defective", label: "Does not work", hint: "Faulty or stopped working" },
  { key: "wrong_item", label: "Wrong item sent", hint: "Different product, size or colour than ordered" },
  { key: "not_as_described", label: "Not as described", hint: "Quality or details differ from the listing" },
  { key: "missing_parts", label: "Missing parts", hint: "Something in the box is missing" },
  { key: "changed_mind", label: "Changed my mind", hint: "Unused and in its original packaging" },
  { key: "other", label: "Something else", hint: "Tell us what happened" },
] as const;
export type ReasonKey = (typeof REASONS)[number]["key"];
export const reasonLabel = (k: string) => REASONS.find((r) => r.key === k)?.label ?? k;

export const RESOLUTIONS = [
  { key: "refund", label: "Refund", hint: "Money back to you" },
  { key: "replacement", label: "Replacement", hint: "The seller sends a new one" },
] as const;

// Tones use the dashboard tokens: these labels only appear inside the dashboards (light and dark).
export const STATUS_INFO: Record<ReturnStatusKey, { label: string; tone: string; customer: string }> = {
  requested: { label: "Waiting for seller", tone: "bg-dash-warning-soft text-dash-warning", customer: "The seller has your request and usually replies within 2 days." },
  approved: { label: "Approved: ship it back", tone: "bg-dash-info-soft text-dash-info", customer: "Pack the item, send it with any courier and add the tracking number here." },
  rejected: { label: "Declined by seller", tone: "bg-dash-danger-soft text-dash-danger", customer: "The seller declined. If you disagree you can ask Srizoni to review it." },
  escalated: { label: "Srizoni is reviewing", tone: "bg-dash-warning-soft text-dash-warning", customer: "Our team is looking at both sides and will decide within 3 days." },
  shipped_back: { label: "On its way back", tone: "bg-dash-info-soft text-dash-info", customer: "The seller will confirm when it arrives." },
  received: { label: "Refund processing", tone: "bg-dash-success-soft text-dash-success", customer: "The return is accepted. Srizoni is sending your refund." },
  refunded: { label: "Refunded", tone: "bg-dash-success-soft text-dash-success", customer: "Your refund was sent." },
  closed: { label: "Closed", tone: "bg-dash-subtle text-dash-muted", customer: "This request is closed." },
};

export function rmaNumber() {
  return `RMA-${Date.now().toString(36).toUpperCase().slice(-5)}${randomInt(100, 999)}`;
}

/** When a delivered order reached the customer (latest "delivered" event, else the last update). */
export function deliveredAt(order: { updatedAt: Date; events?: { status: string; createdAt: Date }[] }): Date {
  return order.events?.filter((e) => e.status === "delivered").at(-1)?.createdAt ?? order.updatedAt;
}

export function returnDeadline(order: { updatedAt: Date; events?: { status: string; createdAt: Date }[] }): Date {
  return new Date(deliveredAt(order).getTime() + RETURN_WINDOW_DAYS * 86_400_000);
}

/** How many units of a line can still be put into a new return request. */
export function returnableQty(quantity: number, existing: { quantity: number; status: string }[]): number {
  const held = existing.filter((r) => (HOLDING_STATUSES as string[]).includes(r.status)).reduce((n, r) => n + r.quantity, 0);
  return Math.max(0, quantity - held);
}

export const money2 = (n: number) => Math.round(n * 100) / 100;
