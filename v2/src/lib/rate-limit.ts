import { NextResponse } from "next/server";

/**
 * Request rate limiting for the endpoints people can abuse: login (password
 * guessing), sign-up, checkout, coupon guessing, reviews.
 *
 * Counters live in this server process's memory. That keeps it free of extra
 * tables or services, and it is enough for one Node process (cPanel / Webuzo
 * run a single one). Two things follow from that:
 *   - counters reset when the app restarts, which only ever lets an attacker
 *     start a fresh window;
 *   - if the app is ever run as several processes, each keeps its own counters,
 *     so the real limit is (limit x processes). Move the store to the database
 *     or Redis at that point; callers only use consume/refund/reset.
 *
 * Fixed windows: the first hit starts a window, hits past `limit` are refused
 * until it ends. Refused hits are not counted, so hammering a blocked endpoint
 * never extends the block.
 */

export type Rule = { limit: number; windowMs: number };
export type LimitResult = { ok: boolean; retryAfterSec: number };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** One place for every limit, so they are easy to review and tune. */
export const RULES = {
  // Login. Every attempt counts up front (so a burst of parallel guesses cannot
  // all slip through before the first failure is recorded); a successful login
  // gives its attempt back.
  loginPair: { limit: 5, windowMs: 15 * MINUTE }, // one address guessing one account
  loginIp: { limit: 40, windowMs: 15 * MINUTE }, // one address spraying many accounts (generous: mobile networks share addresses)
  loginEmail: { limit: 30, windowMs: 15 * MINUTE }, // many addresses against one account
  register: { limit: 20, windowMs: HOUR }, // per address; generous because many people share one mobile-network address
  vendorApply: { limit: 10, windowMs: HOUR },
  passwordChange: { limit: 10, windowMs: 15 * MINUTE }, // per signed-in user: stops guessing "current password"
  addressWrite: { limit: 40, windowMs: 15 * MINUTE }, // per signed-in user: saved delivery addresses
  orderCancel: { limit: 10, windowMs: 15 * MINUTE }, // per signed-in user: cancelling their own orders
  spin: { limit: 5, windowMs: 24 * HOUR }, // per address: spin-the-wheel entries (one per email/phone is enforced in the database)
  returnWrite: { limit: 30, windowMs: HOUR }, // per signed-in user, seller or admin: return requests and their updates
  upload: { limit: 60, windowMs: 15 * MINUTE }, // per signed-in vendor or admin: product photo uploads
  contact: { limit: 5, windowMs: HOUR }, // per address: the public Contact form
  accountDelete: { limit: 10, windowMs: 15 * MINUTE }, // per signed-in user: stops guessing the password
  checkout: { limit: 15, windowMs: 10 * MINUTE }, // per signed-in user
  review: { limit: 20, windowMs: HOUR }, // per signed-in user
  coupon: { limit: 60, windowMs: 10 * MINUTE }, // per address: stops coupon-code guessing
  suggest: { limit: 120, windowMs: MINUTE }, // per address: search-box suggestions
  cartAdd: { limit: 200, windowMs: 10 * MINUTE }, // per address: stops bots creating carts in bulk
  forgotIp: { limit: 10, windowMs: HOUR }, // reset-link requests per address
  forgotEmail: { limit: 3, windowMs: HOUR }, // reset-link emails per account, so nobody can flood an inbox
  resetIp: { limit: 20, windowMs: 15 * MINUTE }, // reset-link submissions per address
} satisfies Record<string, Rule>;

type Entry = { count: number; resetAt: number };

const MAX_KEYS = 20_000;
const g = globalThis as unknown as { __rateLimitStore?: Map<string, Entry>; __rateLimitSweptAt?: number };
// globalThis so dev hot-reloads and separately bundled routes share one store.
const store: Map<string, Entry> = (g.__rateLimitStore ??= new Map());

function sweep(nowMs: number) {
  // Drop expired windows at most once a minute, and always when the map is full.
  if (store.size < MAX_KEYS && nowMs - (g.__rateLimitSweptAt ?? 0) < MINUTE) return;
  g.__rateLimitSweptAt = nowMs;
  for (const [k, e] of store) if (e.resetAt <= nowMs) store.delete(k);
  // Still full of live windows (a flood from many addresses): drop the oldest.
  for (const k of store.keys()) {
    if (store.size < MAX_KEYS) break;
    store.delete(k);
  }
}

/** Count one hit against `name:key`. `ok:false` means the caller is over the limit. */
export function consume(name: string, key: string, rule: Rule, nowMs: number = Date.now()): LimitResult {
  sweep(nowMs);
  const k = `${name}:${key}`;
  let e = store.get(k);
  if (!e || e.resetAt <= nowMs) {
    e = { count: 0, resetAt: nowMs + rule.windowMs };
    store.set(k, e);
  }
  if (e.count >= rule.limit) return { ok: false, retryAfterSec: Math.max(1, Math.ceil((e.resetAt - nowMs) / 1000)) };
  e.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

/** Give one hit back (a login that succeeded should not use up the allowance). */
export function refund(name: string, key: string) {
  const e = store.get(`${name}:${key}`);
  if (e && e.count > 0) e.count -= 1;
}

/** Forget a counter entirely. */
export function reset(name: string, key: string) {
  store.delete(`${name}:${key}`);
}

/** Test helper: empty the store. */
export function clearAll() {
  store.clear();
}

type HeaderBag = { get(name: string): string | null } | Record<string, string | string[] | undefined>;

function header(headers: HeaderBag, name: string): string | undefined {
  if (typeof (headers as { get?: unknown }).get === "function") return (headers as { get(n: string): string | null }).get(name) ?? undefined;
  const v = (headers as Record<string, string | string[] | undefined>)[name];
  return Array.isArray(v) ? v.join(",") : v;
}

/**
 * The caller's address, as the reverse proxy in front of the app saw it.
 *
 * `X-Forwarded-For` is a list: each proxy appends the address it received the
 * request from, and anything before that is whatever the client chose to send.
 * So only the entry added by OUR proxy can be trusted, which is the one
 * TRUSTED_PROXY_HOPS places from the end (default 1: one proxy such as
 * Apache/Nginx on cPanel, or Vercel). Reading the first entry instead would let
 * anyone dodge the limits by sending a different fake address on every request.
 *
 * Returns "unknown" when there is no usable header; all such callers then share
 * one bucket, which errs on the side of limiting.
 */
export function clientIp(headers: HeaderBag): string {
  const raw = Number(process.env.TRUSTED_PROXY_HOPS ?? 1);
  const hops = Number.isInteger(raw) && raw >= 1 && raw <= 5 ? raw : 1;
  const parts = (header(headers, "x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const ip = parts[parts.length - hops];
  return ip ? ip.slice(0, 64) : "unknown";
}

/** "about 3 minutes" / "30 seconds", for messages. */
export function waitText(sec: number): string {
  if (sec < 60) return `${sec} second${sec === 1 ? "" : "s"}`;
  const m = Math.ceil(sec / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}

/** The 429 every limited route sends. `error` is a plain string the forms already display. */
export function tooManyResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: `Too many attempts. Please try again in ${waitText(retryAfterSec)}.`, retryAfterSec },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

/**
 * Route helper: returns the 429 to send, or null to carry on.
 * `key` defaults to the caller's address; pass a user id for per-user limits.
 */
export function limit(req: Request, name: keyof typeof RULES, key?: string): NextResponse | null {
  const r = consume(name, key ?? clientIp(req.headers), RULES[name]);
  return r.ok ? null : tooManyResponse(r.retryAfterSec);
}
