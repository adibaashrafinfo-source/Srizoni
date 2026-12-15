import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { limit } from "@/lib/rate-limit";
import { CONTACT_HOURLY_CAP, contactSchema } from "@/lib/contact-input";
import { notifyContactMessage } from "@/lib/contact-notify";

// POST /api/contact { name, email, phone?, message, website? }
// Public. Saves the message for Admin > Messages and, if email is set up and a support
// address is entered, tells the shop by email. Messages that pass the checks are limited per address and overall.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: "Preview only: messages can be sent once the database is connected." }, { status: 503 });

  // Check the form first, so someone correcting a typo does not use up their allowance.
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { website, ...data } = parsed.data;

  // A hidden field only a bot fills in: look sent, save nothing.
  if (website && website.trim() !== "") return NextResponse.json({ ok: true }, { status: 201 });

  const limited = limit(req, "contact");
  if (limited) return limited;

  const recent = await prisma.contactMessage.count({ where: { createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } });
  if (recent >= CONTACT_HOURLY_CAP) {
    return NextResponse.json({ error: "We are getting a lot of messages right now. Please try again in a little while." }, { status: 503 });
  }

  const saved = await prisma.contactMessage.create({ data: { name: data.name, email: data.email, phone: data.phone ?? null, message: data.message } });
  void notifyContactMessage(saved);
  return NextResponse.json({ ok: true }, { status: 201 });
}
