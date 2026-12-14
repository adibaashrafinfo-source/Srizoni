/**
 * Steadfast courier API client (server only).
 *
 * Keys come from the server environment (STEADFAST_API_KEY and
 * STEADFAST_SECRET_KEY) and are only ever sent to the courier in request
 * headers. They are never logged, stored, or put in a response or page.
 *
 * Every call has a timeout. Failures come back as a short message for the
 * admin plus `uncertain`: true when the courier may have acted even though we
 * did not get a clear answer (timeout, dropped connection, server error), so
 * the caller can warn before anyone books the same parcel twice.
 */

const DEFAULT_BASE_URL = "https://portal.packzy.com/api/v1";
const TIMEOUT_MS = 15_000;

export type SteadfastConfig = { apiKey: string; secretKey: string; baseUrl: string };

/**
 * STEADFAST_BASE_URL exists so the integration can be tested against a stand-in
 * server. Only https is accepted, apart from this machine itself.
 */
function safeBaseUrl(raw: string | undefined): string {
  const value = (raw ?? "").trim().replace(/\/+$/, "");
  if (!value) return DEFAULT_BASE_URL;
  try {
    const u = new URL(value);
    const local = u.hostname === "127.0.0.1" || u.hostname === "localhost";
    if (u.protocol === "https:" || (u.protocol === "http:" && local)) return value;
  } catch {
    /* fall through */
  }
  return DEFAULT_BASE_URL;
}

export function steadfastConfig(): SteadfastConfig | null {
  const apiKey = (process.env.STEADFAST_API_KEY ?? "").trim();
  const secretKey = (process.env.STEADFAST_SECRET_KEY ?? "").trim();
  if (!apiKey || !secretKey) return null;
  return { apiKey, secretKey, baseUrl: safeBaseUrl(process.env.STEADFAST_BASE_URL) };
}

export type SteadfastFailure = { ok: false; error: string; uncertain: boolean };

export type CreatedConsignment = {
  ok: true;
  consignmentId: string;
  trackingCode: string;
  /** The courier's own status word, e.g. "in_review". */
  status: string;
};

export type ParcelRequest = {
  /** Unique per parcel on the courier's side. */
  invoice: string;
  name: string;
  /** 11-digit Bangladesh mobile. */
  phone: string;
  address: string;
  /** Cash to collect in taka; 0 when already paid. */
  codTaka: number;
  note?: string;
};

type Json = Record<string, unknown>;

/** A short, safe message out of whatever error shape the courier sent. */
function describe(body: unknown, fallback: string): string {
  if (body && typeof body === "object") {
    const b = body as Json;
    if (b.errors && typeof b.errors === "object") {
      const parts = Object.entries(b.errors as Json).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`);
      if (parts.length) return parts.join("; ").slice(0, 200);
    }
    if (typeof b.message === "string" && b.message.trim()) return b.message.trim().slice(0, 200);
  }
  return fallback;
}

async function request(cfg: SteadfastConfig, method: "GET" | "POST", path: string, body?: unknown): Promise<{ ok: true; json: Json } | SteadfastFailure> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}${path}`, {
      method,
      headers: { "Api-Key": cfg.apiKey, "Secret-Key": cfg.secretKey, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl.signal,
      cache: "no-store",
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      uncertain: true,
      error: timedOut ? "The courier did not answer in time." : "Could not reach the courier.",
    };
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text().catch(() => "");
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }

  if (res.status === 401 || res.status === 403) {
    return { ok: false, uncertain: false, error: "The courier rejected the API keys. Check STEADFAST_API_KEY and STEADFAST_SECRET_KEY on the server." };
  }
  if (res.status >= 500) {
    return { ok: false, uncertain: true, error: `The courier had a problem (HTTP ${res.status}).` };
  }
  if (!json || typeof json !== "object") {
    // A 2xx that is not JSON: we cannot tell whether it worked.
    return { ok: false, uncertain: res.ok, error: "The courier sent an answer we could not read." };
  }
  const j = json as Json;
  // Steadfast reports its own status inside the body as well as in HTTP.
  const inner = typeof j.status === "number" ? j.status : res.status;
  if (!res.ok || inner < 200 || inner >= 300) {
    return { ok: false, uncertain: false, error: describe(j, `The courier refused the request (HTTP ${res.status}).`) };
  }
  return { ok: true, json: j };
}

/** Book one parcel. */
export async function createConsignment(cfg: SteadfastConfig, parcel: ParcelRequest): Promise<CreatedConsignment | SteadfastFailure> {
  const r = await request(cfg, "POST", "/create_order", {
    invoice: parcel.invoice,
    recipient_name: parcel.name,
    recipient_phone: parcel.phone,
    recipient_address: parcel.address,
    cod_amount: parcel.codTaka,
    ...(parcel.note ? { note: parcel.note } : {}),
  });
  if (!r.ok) return r;
  const c = r.json.consignment as Json | undefined;
  const id = c && (typeof c.consignment_id === "number" || typeof c.consignment_id === "string") ? String(c.consignment_id) : "";
  const tracking = c && typeof c.tracking_code === "string" ? c.tracking_code : "";
  if (!id) {
    // The courier said yes but gave no consignment: it may exist, so treat as uncertain.
    return { ok: false, uncertain: true, error: "The courier accepted the parcel but did not return its id." };
  }
  return { ok: true, consignmentId: id, trackingCode: tracking.slice(0, 64), status: typeof c?.status === "string" ? c.status : "in_review" };
}

/** The courier's current status word for a parcel. */
export async function fetchStatus(cfg: SteadfastConfig, consignmentId: string): Promise<{ ok: true; status: string } | SteadfastFailure> {
  if (!/^\d{1,20}$/.test(consignmentId)) return { ok: false, uncertain: false, error: "This booking has no valid courier id." };
  const r = await request(cfg, "GET", `/status_by_cid/${consignmentId}`);
  if (!r.ok) return r;
  const s = r.json.delivery_status;
  if (typeof s !== "string" || !s) return { ok: false, uncertain: false, error: "The courier did not say where the parcel is." };
  return { ok: true, status: s.slice(0, 60) };
}

/** Public tracking page for a code. */
export function trackingUrlFor(trackingCode: string): string | null {
  return /^[A-Za-z0-9-]{1,64}$/.test(trackingCode) ? `https://steadfast.com.bd/t/${trackingCode}` : null;
}
