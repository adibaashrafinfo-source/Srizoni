import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";

/**
 * Text messages through sms.net.bd (Alpha SMS). The key is an environment variable in the hosting panel; without it
 * every message is only written to the log as "skipped". Nothing here ever throws: a failed SMS must not fail an order.
 */
export const smsReady = () => Boolean(process.env.SMS_API_KEY?.trim());
export type SmsKind = "placed" | "dispatched" | "delivered" | "cancelled" | "test";

/** 8801XXXXXXXXX, or null when it is not a Bangladeshi mobile number. */
export function smsNumber(phone: string): string | null {
  const d = phone.replace(/\D/g, "").replace(/^(88)?0?/, "");
  return /^1\d{9}$/.test(d) ? `880${d}` : null;
}

export async function sendSms(phone: string, message: string, kind: SmsKind, orderId?: number): Promise<{ status: "sent" | "failed" | "skipped"; error?: string }> {
  if (isDemo) return { status: "skipped" };
  const to = smsNumber(phone);
  let status: "sent" | "failed" | "skipped" = "failed";
  let error: string | undefined;
  if (!to) error = "Not a Bangladeshi mobile number";
  else if (!smsReady()) { status = "skipped"; error = "SMS is not set up"; }
  else {
    try {
      const body = new URLSearchParams({ api_key: process.env.SMS_API_KEY!.trim(), msg: message, to });
      if (process.env.SMS_SENDER_ID?.trim()) body.set("sender_id", process.env.SMS_SENDER_ID.trim());
      const url = (process.env.SMS_BASE_URL?.trim() || "https://api.sms.net.bd").replace(/\/+$/, "");
      const res = await fetch(`${url}/sendsms`, { method: "POST", body, cache: "no-store", signal: AbortSignal.timeout(15_000) });
      const r = (await res.json().catch(() => null)) as { error?: number | string; msg?: string } | null;
      if (res.ok && r && Number(r.error) === 0) status = "sent";
      else error = r?.msg ? `${r.error}: ${r.msg}` : `SMS service answered ${res.status}`;
    } catch {
      error = "SMS service did not answer";
    }
  }
  await db.smsLog.create({ data: { phone: to ?? phone.slice(0, 20), message: message.slice(0, 480), kind, status, error: error?.slice(0, 200) ?? null, orderId: orderId ?? null } }).catch((e) => console.error("sms log", e));
  return { status, error };
}

/** Tells the shopper about their order. Fire and forget: call after the change is saved. */
export function notifyOrder(kind: Exclude<SmsKind, "test">, orderId: number, parcel?: { courier?: string | null; trackingNumber?: string | null }): void {
  if (isDemo) return;
  (async () => {
    const o = await db.order.findUnique({ where: { id: orderId }, select: { orderNumber: true, totalAmount: true, shippingAddress: true } });
    const phone = (o?.shippingAddress as { phone?: string } | null)?.phone;
    if (!o || !phone) return;
    // Plain English and "Tk": non-Latin characters make every SMS several times more expensive.
    const text = kind === "placed" ? `Srizoni: we received your order ${o.orderNumber}, total Tk ${Math.round(Number(o.totalAmount))}. Track it in My account.`
      : kind === "dispatched" ? `Srizoni: your order ${o.orderNumber} is ${parcel?.courier ? `with ${parcel.courier}` : "on the way"}${parcel?.trackingNumber ? `, tracking ${parcel.trackingNumber}` : ""}.`
      : kind === "delivered" ? `Srizoni: your order ${o.orderNumber} parcel has been delivered. Thank you.`
      : `Srizoni: your order ${o.orderNumber} has been cancelled.`;
    await sendSms(phone, text, kind, orderId);
  })().catch((e) => console.error("sms notify", orderId, e));
}
