export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { clientIp, limit } from "@/lib/rate-limit";
import { getSiteContent } from "@/lib/site-content";
import { SPIN_COUPON_HOURS, SPIN_PRIZES, spinContactSchema, type SpinPrize, type SpinResponse } from "@/lib/spin-wheel";

const bodySchema = z.object({ contact: spinContactSchema });
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I

const part = () => Array.from({ length: 4 }, () => CHARS[randomInt(CHARS.length)]).join("");
const newCode = () => `SRZ-${part()}-${part()}`;

/** Weighted draw with a cryptographic random number, skipping prizes that have run out. */
function draw(wins: Map<string, number>): SpinPrize {
  const open = SPIN_PRIZES.filter((p) => p.maxWins === null || (wins.get(p.key) ?? 0) < p.maxWins);
  let r = randomInt(open.reduce((n, p) => n + p.weight, 0));
  for (const p of open) { if (r < p.weight) return p; r -= p.weight; }
  return open[open.length - 1];
}

function answer(p: SpinPrize, code: string | null, expiresAt: Date | null, preview = false) {
  const body: SpinResponse = { prizeKey: p.key, index: SPIN_PRIZES.indexOf(p), title: p.title, code, minOrder: p.minOrder, expiresAt: expiresAt?.toISOString() ?? null, ...(preview ? { preview } : {}) };
  return NextResponse.json(body);
}

// POST /api/spin { contact } — one spin per email or phone number. The server picks the prize; the wheel animates to it.
export async function POST(req: Request) {
  const site = await getSiteContent();
  if (!site.spinWheel.enabled) return NextResponse.json({ error: "The spin wheel is not running right now." }, { status: 404 });
  const limited = limit(req, "spin");
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid email or mobile number" }, { status: 400 });
  const contact = parsed.data.contact;
  const expiresAt = new Date(Date.now() + SPIN_COUPON_HOURS * 3_600_000);

  // Design preview has no database: show a prize, but nothing is saved and the code will not work at checkout.
  if (isDemo) { const p = draw(new Map()); return answer(p, p.type === "none" ? null : newCode(), p.type === "none" ? null : expiresAt, true); }

  const already = "This email or mobile number has already spun the wheel.";
  if (await db.spinEntry.findUnique({ where: { contact }, select: { id: true } })) return NextResponse.json({ error: already }, { status: 409 });
  const counts = await db.spinEntry.groupBy({ by: ["prizeKey"], _count: { _all: true } });
  const prize = draw(new Map(counts.map((c) => [c.prizeKey, c._count._all])));

  for (let attempt = 0; attempt < 3; attempt++) {
    const code = prize.type === "none" ? null : newCode();
    try {
      await db.$transaction(async (tx) => {
        const promo = code
          ? await tx.promoCode.create({ data: { code, discountType: prize.type as "percentage" | "fixed" | "free_shipping", discountValue: prize.value, minOrderAmount: prize.minOrder, maxUses: 1, expiresAt, source: "spin" } })
          : null;
        await tx.spinEntry.create({ data: { contact, ip: clientIp(req.headers).slice(0, 45), prizeKey: prize.key, promoCodeId: promo?.id ?? null } });
      });
      return answer(prize, code, code ? expiresAt : null);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        const target = String((e.meta as { target?: unknown } | undefined)?.target ?? "");
        if (target.includes("contact")) return NextResponse.json({ error: already }, { status: 409 });
        continue; // a coupon code collided: draw a new code
      }
      throw e;
    }
  }
  return NextResponse.json({ error: "Please try again." }, { status: 503 });
}
