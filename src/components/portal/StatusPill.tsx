/**
 * One status badge for every table: the colour says what kind of state it is, the text says
 * which (colour is never the only signal). Tones: success (done/good), warning (waiting on
 * someone), danger (failed/cancelled), info (in progress), neutral (anything else).
 */

export type PillTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONES: Record<string, PillTone> = {
  // orders
  PENDING_PAYMENT: "warning",
  PAID: "info",
  PROCESSING: "info",
  SHIPPED: "info",
  DELIVERED: "success",
  CANCELLED: "danger",
  // payments
  PENDING_VERIFICATION: "warning",
  VERIFIED: "success",
  FAILED: "danger",
  REFUNDED: "neutral",
  // vendors
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "danger",
  SUSPENDED: "danger",
};

export function toneFor(value: string): PillTone {
  return TONES[value] ?? "neutral";
}

const human = (v: string) => {
  const t = v.replace(/_/g, " ").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function StatusPill({ status, label, tone }: { status: string; label?: string; tone?: PillTone }) {
  return <span className={`status-pill is-${tone ?? toneFor(status)}`}>{label ?? human(status)}</span>;
}
