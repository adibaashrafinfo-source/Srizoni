/**
 * Booking a parcel with a courier company through its API. Server only: the keys come from the hosting panel's
 * environment variables and never reach a browser. A courier with no keys simply is not offered.
 * Request shapes follow Steadfast's, Pathao's and RedX's published integrations; none has been run against a live
 * account yet (see docs/DELIVERY_PLAN_BN.md).
 */
export type CourierId = "steadfast" | "pathao" | "redx";
export const COURIERS: { id: CourierId; name: string; env: string[] }[] = [
  { id: "steadfast", name: "Steadfast", env: ["STEADFAST_API_KEY", "STEADFAST_SECRET_KEY"] },
  { id: "pathao", name: "Pathao Courier", env: ["PATHAO_CLIENT_ID", "PATHAO_CLIENT_SECRET", "PATHAO_USERNAME", "PATHAO_PASSWORD", "PATHAO_STORE_ID"] },
  { id: "redx", name: "RedX", env: ["REDX_ACCESS_TOKEN"] },
];
const env = (k: string) => process.env[k]?.trim() || "";
const base = (k: string, fallback: string) => (env(k) || fallback).replace(/\/+$/, "");
export const courierSetup = () => COURIERS.map((c) => ({ ...c, missing: c.env.filter((k) => !env(k)) })).map((c) => ({ ...c, ready: c.missing.length === 0 }));
export const readyCouriers = () => courierSetup().filter((c) => c.ready).map((c) => ({ id: c.id, name: c.name }));
export const courierName = (id: string) => COURIERS.find((c) => c.id === id)?.name ?? id;

/** The courier said no: nothing was booked, so trying again is safe. */
export class CourierRefused extends Error {}
/** No clear answer (timeout, broken reply): it may or may not be booked. */
export class CourierUnknown extends Error {}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
async function call(url: string, init: RequestInit & { json?: unknown } = {}): Promise<Json> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, { ...rest, headers: { Accept: "application/json", "Content-Type": "application/json", ...headers }, body: json === undefined ? undefined : JSON.stringify(json), cache: "no-store", signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new CourierUnknown("The courier did not answer.");
  }
  const body = (await res.json().catch(() => null)) as Json | null;
  if (res.status >= 500) throw new CourierUnknown(`The courier's system failed (${res.status}).`);
  if (res.status >= 400) throw new CourierRefused(reason(body) || `The courier refused (${res.status}).`);
  if (!body) throw new CourierUnknown("The courier's answer could not be read.");
  return body;
}
function reason(b: Json | null): string {
  if (!b) return "";
  const errors = b.errors && typeof b.errors === "object" ? Object.values(b.errors).flat().filter((x) => typeof x === "string") : [];
  return [typeof b.message === "string" ? b.message : "", ...errors].filter(Boolean).join(" ").slice(0, 200);
}

export type Booking = { invoice: string; name: string; phone: string; address: string; cod: number; value: number; quantity: number; description: string; weightKg: number; areaId?: number; areaName?: string };
export type Booked = { ref: string; tracking: string; status: string };

/** 01XXXXXXXXX, whatever way the number was written. */
export function localPhone(p: string): string {
  const d = p.replace(/\D/g, "");
  return d.startsWith("880") ? d.slice(2) : d;
}

const steadfastBase = () => base("STEADFAST_BASE_URL", "https://portal.packzy.com/api/v1");
const steadfastHeaders = () => ({ "Api-Key": env("STEADFAST_API_KEY"), "Secret-Key": env("STEADFAST_SECRET_KEY") });

const pathaoBase = () => base("PATHAO_BASE_URL", "https://api-hermes.pathao.com");
let pathaoToken: { value: string; until: number; key: string } | null = null;
async function pathaoHeaders() {
  const key = `${pathaoBase()}|${env("PATHAO_CLIENT_ID")}|${env("PATHAO_USERNAME")}`;
  if (!pathaoToken || pathaoToken.key !== key || pathaoToken.until < Date.now()) {
    let r: Json;
    try {
      r = await call(`${pathaoBase()}/aladdin/api/v1/issue-token`, { method: "POST", json: { client_id: env("PATHAO_CLIENT_ID"), client_secret: env("PATHAO_CLIENT_SECRET"), username: env("PATHAO_USERNAME"), password: env("PATHAO_PASSWORD"), grant_type: "password" } });
    } catch (e) {
      throw new CourierRefused(`Pathao sign-in failed: ${e instanceof Error ? e.message : ""}`); // nothing was booked
    }
    if (!r.access_token) throw new CourierRefused("Pathao sign-in failed. Check the Pathao keys.");
    pathaoToken = { value: String(r.access_token), until: Date.now() + Math.max(60, Number(r.expires_in) || 3600) * 1000 - 60_000, key };
  }
  return { Authorization: `Bearer ${pathaoToken.value}` };
}

const redxBase = () => base("REDX_BASE_URL", "https://openapi.redx.com.bd/v1.0.0-beta");
const redxHeaders = () => ({ "API-ACCESS-TOKEN": `Bearer ${env("REDX_ACCESS_TOKEN")}` });

export async function bookWithCourier(id: CourierId, b: Booking): Promise<Booked> {
  if (id === "steadfast") {
    const r = await call(`${steadfastBase()}/create_order`, { method: "POST", headers: steadfastHeaders(), json: { invoice: b.invoice, recipient_name: b.name.slice(0, 100), recipient_phone: b.phone, recipient_address: b.address.slice(0, 250), cod_amount: b.cod, item_description: b.description.slice(0, 250) } });
    const c = r.consignment as Json | undefined;
    if (Number(r.status) !== 200 || !c?.consignment_id) {
      if (Number(r.status) && Number(r.status) !== 200) throw new CourierRefused(reason(r) || "Steadfast refused the parcel.");
      throw new CourierUnknown("Steadfast's answer had no consignment number.");
    }
    return { ref: String(c.consignment_id), tracking: String(c.tracking_code || c.consignment_id), status: String(c.status || "in_review") };
  }
  if (id === "pathao") {
    const headers = await pathaoHeaders();
    const r = await call(`${pathaoBase()}/aladdin/api/v1/orders`, { method: "POST", headers, json: {
      store_id: Number(env("PATHAO_STORE_ID")), merchant_order_id: b.invoice, recipient_name: b.name.slice(0, 100), recipient_phone: b.phone, recipient_address: b.address.slice(0, 220),
      delivery_type: 48, item_type: 2, item_quantity: b.quantity, item_weight: Math.min(10, Math.max(0.5, b.weightKg)), amount_to_collect: Math.round(b.cod), item_description: b.description.slice(0, 250),
    } });
    const d = r.data as Json | undefined;
    if (!d?.consignment_id) throw new CourierUnknown("Pathao's answer had no consignment number.");
    return { ref: String(d.consignment_id), tracking: String(d.consignment_id), status: String(d.order_status || "Pending") };
  }
  if (!b.areaId || !b.areaName) throw new CourierRefused("Choose the RedX delivery area.");
  const r = await call(`${redxBase()}/parcel`, { method: "POST", headers: redxHeaders(), json: {
    customer_name: b.name, customer_phone: b.phone, delivery_area: b.areaName, delivery_area_id: b.areaId, customer_address: b.address, merchant_invoice_id: b.invoice,
    cash_collection_amount: String(Math.round(b.cod)), parcel_weight: Math.round(b.weightKg * 1000), value: Math.round(b.value),
    ...(env("REDX_PICKUP_STORE_ID") ? { pickup_store_id: Number(env("REDX_PICKUP_STORE_ID")) } : {}),
  } });
  if (!r.tracking_id) throw new CourierUnknown("RedX's answer had no tracking number.");
  return { ref: String(r.tracking_id), tracking: String(r.tracking_id), status: "Booked" };
}

/** The courier's own word for where the parcel is. */
export async function courierStatusOf(id: CourierId, ref: string): Promise<string> {
  const r = id === "steadfast" ? await call(`${steadfastBase()}/status_by_cid/${encodeURIComponent(ref)}`, { headers: steadfastHeaders() })
    : id === "pathao" ? await call(`${pathaoBase()}/aladdin/api/v1/orders/${encodeURIComponent(ref)}`, { headers: await pathaoHeaders() })
    : await call(`${redxBase()}/parcel/info/${encodeURIComponent(ref)}`, { headers: redxHeaders() });
  const status = id === "steadfast" ? r.delivery_status : id === "pathao" ? (r.data as Json | undefined)?.order_status : (r.parcel as Json | undefined)?.status;
  if (!status) throw new CourierUnknown("The courier gave no status.");
  return String(status).slice(0, 80);
}

export type Area = { id: number; name: string };
let areas: { at: number; rows: Area[] } | null = null;
/** RedX books by its own area numbers, so the person booking picks one. */
export async function redxAreas(): Promise<Area[]> {
  if (!areas || Date.now() - areas.at > 3_600_000) {
    const r = await call(`${redxBase()}/areas`, { headers: redxHeaders() });
    const rows = (Array.isArray(r.areas) ? r.areas : []) as Json[];
    areas = { at: Date.now(), rows: rows.filter((a) => a?.id && a?.name).map((a) => ({ id: Number(a.id), name: a.district_name ? `${a.name}, ${a.district_name}` : String(a.name) })) };
    if (!areas.rows.length) { areas = null; throw new CourierUnknown("RedX sent no areas."); }
  }
  return areas.rows;
}
