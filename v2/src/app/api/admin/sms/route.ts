export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { sendSms, smsReady } from "@/lib/sms";
import { consume } from "@/lib/rate-limit";

// "Send a test SMS" on the setup page. Every message costs money, so a few per quarter hour is enough.
export async function POST(req: Request) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = z.object({ phone: z.string().trim().regex(/^01\d{9}$/, "Enter an 11-digit mobile number.") }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  if (!smsReady()) return NextResponse.json({ error: "SMS is not set up: add SMS_API_KEY in the hosting panel." }, { status: 400 });
  if (!consume("smsTest", String(admin.id), { limit: 5, windowMs: 15 * 60_000 }).ok) return NextResponse.json({ error: "Too many test messages. Try again later." }, { status: 429 });
  const r = await sendSms(parsed.data.phone, "Srizoni: this is a test message.", "test");
  return r.status === "sent" ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error ?? "Not sent" }, { status: 502 });
}
