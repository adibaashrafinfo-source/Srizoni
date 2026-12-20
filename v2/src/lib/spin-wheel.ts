import { z } from "zod";

/**
 * Spin-the-wheel promotion (adapted from the owner's spin-wheel pack, English only).
 * The prize is drawn on the SERVER (`/api/spin`), saved as a single-use PromoCode, and checked again at checkout.
 * The wheel animation and anything kept in the browser are display only.
 */
export type SpinPrizeType = "percentage" | "fixed" | "free_shipping" | "none";
export type SpinPrize = {
  key: string;
  label: string; // on the wheel
  title: string; // on the result card
  type: SpinPrizeType;
  value: number;
  weight: number; // relative chance
  minOrder: number;
  maxWins: number | null; // stop giving this prize after this many wins (null = no limit)
  fill: string; // Tailwind fill class (brand tokens only)
  text: string; // Tailwind fill class for the label
};

export const SPIN_PRIZES: SpinPrize[] = [
  { key: "pct5", label: "5% OFF", title: "5% off", type: "percentage", value: 5, weight: 35, minOrder: 500, maxWins: 500, fill: "fill-srizoni-blue", text: "fill-white" },
  { key: "pct10", label: "10% OFF", title: "10% off", type: "percentage", value: 10, weight: 25, minOrder: 1000, maxWins: 200, fill: "fill-srizoni-orange", text: "fill-white" },
  { key: "pct20", label: "20% OFF", title: "20% off", type: "percentage", value: 20, weight: 5, minOrder: 2000, maxWins: 50, fill: "fill-srizoni-gold", text: "fill-srizoni-ink" },
  { key: "tk50", label: "৳50 OFF", title: "৳50 off", type: "fixed", value: 50, weight: 15, minOrder: 500, maxWins: 300, fill: "fill-srizoni-green", text: "fill-white" },
  { key: "ship", label: "FREE SHIP", title: "Free shipping", type: "free_shipping", value: 0, weight: 10, minOrder: 300, maxWins: 200, fill: "fill-srizoni-pink", text: "fill-white" },
  { key: "none", label: "TRY AGAIN", title: "No prize this time", type: "none", value: 0, weight: 10, minOrder: 0, maxWins: null, fill: "fill-srizoni-muted", text: "fill-white" },
];

export const SPIN_COUPON_HOURS = 72;
export const SPIN_POPUP_DELAY_MS = 5000;
export const SPIN_ANIMATION_MS = 4000;

/** Email (lower-cased) or a Bangladesh mobile number (normalised to 01XXXXXXXXX). */
export const spinContactSchema = z
  .string()
  .trim()
  .max(255)
  .transform((v) => (v.includes("@") ? v.toLowerCase() : v.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "")))
  .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^01[3-9]\d{8}$/.test(v), "Enter a valid email or Bangladesh mobile number");

export type SpinResponse = { prizeKey: string; index: number; title: string; code: string | null; minOrder: number; expiresAt: string | null; preview?: boolean; expired?: boolean };

// ---- Browser storage (display only: the server decides who may spin and whether a code is valid) ----
const STATE_KEY = "srz_spin_state"; // "spun" | "dismissed"
const COUPON_KEY = "srz_spin_coupon";
const SESSION_KEY = "srz_spin_closed";

export type StoredSpinCoupon = { code: string; label: string; expiresAt: string };

const safe = <T,>(fn: () => T, fallback: T): T => { try { return fn(); } catch { return fallback; } };

export function spinPopupAllowed(): boolean {
  return safe(() => !localStorage.getItem(STATE_KEY) && !sessionStorage.getItem(SESSION_KEY), false);
}
export function markSpinState(state: "spun" | "dismissed") { safe(() => localStorage.setItem(STATE_KEY, state), undefined); }
export function markSpinClosedForSession() { safe(() => sessionStorage.setItem(SESSION_KEY, "1"), undefined); }
export function saveSpinCoupon(c: StoredSpinCoupon) { safe(() => localStorage.setItem(COUPON_KEY, JSON.stringify(c)), undefined); }
export function readSpinCoupon(): StoredSpinCoupon | null {
  return safe(() => {
    const raw = localStorage.getItem(COUPON_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as StoredSpinCoupon;
    if (typeof c?.code !== "string" || !/^SRZ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c.code) || new Date(c.expiresAt) < new Date()) {
      localStorage.removeItem(COUPON_KEY);
      return null;
    }
    return c;
  }, null);
}
// The last result is kept so the small launcher can show it again after the popup was closed.
const LAST_KEY = "srz_spin_last";
export function saveLastSpin(r: SpinResponse) { safe(() => localStorage.setItem(LAST_KEY, JSON.stringify(r)), undefined); }
export function readLastSpin(): SpinResponse | null {
  return safe(() => {
    const r = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null") as SpinResponse | null;
    if (!r || typeof r.index !== "number" || typeof r.title !== "string") return null;
    if (r.code && r.expiresAt && new Date(r.expiresAt) < new Date()) return { ...r, code: null, expired: true } as SpinResponse;
    return r;
  }, null);
}
export function clearSpinCoupon() { safe(() => localStorage.removeItem(COUPON_KEY), undefined); }
