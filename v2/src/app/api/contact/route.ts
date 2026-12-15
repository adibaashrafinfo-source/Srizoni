export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { CONTACT_HOURLY_CAP, contactSchema } from "@/lib/contact-input";
import { isMailAddress, mailConfig, sendMail } from "@/lib/mailer";

// POST /api/contact — public. Saved for Admin > Messages; if mail and CONTACT_NOTIFY_EMAIL (or SUPPORT_EMAIL) are set, the shop is told by email too.
export async function POST(req: Request) {
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const f = parsed.error.flatten().fieldErrors;
    return NextResponse.json({ error: Object.values(f).flat()[0] ?? "Check the form and try again." }, { status: 400 });
  }
  const { website, ...data } = parsed.data;
  if (website && website.trim() !== "") return NextResponse.json({ ok: true }, { status: 201 }); // bot: look sent, save nothing

  const limited = limit(req, "contact");
  if (limited) return limited;
  const recent = await db.contactMessage.count({ where: { createdAt: { gte: new Date(Date.now() - 3600_000) } } });
  if (recent >= CONTACT_HOURLY_CAP) return NextResponse.json({ error: "We are getting a lot of messages right now. Please try again in a little while." }, { status: 503 });

  const saved = await db.contactMessage.create({ data: { name: data.name, email: data.email, phone: data.phone ?? null, message: data.message } });
  void notify(saved);
  return NextResponse.json({ ok: true }, { status: 201 });
}

async function notify(m: { name: string; email: string; phone: string | null; message: string }) {
  try {
    const to = (process.env.CONTACT_NOTIFY_EMAIL || process.env.SUPPORT_EMAIL || "").trim();
    if (!mailConfig() || !isMailAddress(to)) return;
    const text = ["New message from the Contact form.", "", `From: ${m.name} <${m.email}>`, m.phone ? `Phone: ${m.phone}` : null, "", m.message, "", `Reply to the sender at ${m.email}. Messages are also in Admin > Messages.`].filter((l) => l !== null).join("\n");
    const r = await sendMail({ to, subject: "New message from the Srizoni.com Contact form", text });
    if (!r.ok) console.error("contact notification failed:", r.error);
  } catch (e) {
    console.error("contact notification failed:", e instanceof Error ? e.message : "unknown error");
  }
}
