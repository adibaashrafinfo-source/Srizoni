export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { mailConfig, sendMail } from "@/lib/mailer";
import { hashToken, passwordChangedEmail, resetSchema } from "@/lib/password-reset";

const INVALID = "This link is invalid or has expired. Request a new one.";
class Invalid extends Error {}

// POST /api/account/reset { token, password } — the link works once; using it cancels the account's other links
// and ends every sign-in the account already has (sessionVersion + 1).
export async function POST(req: Request) {
  const limited = limit(req, "resetIp");
  if (limited) return limited;
  const parsed = resetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const bad = parsed.error.flatten().fieldErrors;
    // A malformed token and an unknown one look the same from outside.
    if (bad.token) return NextResponse.json({ error: INVALID }, { status: 400 });
    return NextResponse.json({ error: bad.password?.[0] ?? "Invalid password" }, { status: 400 });
  }
  const { token, password } = parsed.data;
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { name: true, email: true } } } });
  if (!row || row.usedAt || row.expiresAt.getTime() <= Date.now()) return NextResponse.json({ error: INVALID }, { status: 400 });

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await db.$transaction(async (tx) => {
      // Claim the link first: two submissions of the same link, only one gets count 1.
      const claimed = await tx.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
      if (claimed.count !== 1) throw new Invalid();
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash, sessionVersion: { increment: 1 } } });
      await tx.passwordResetToken.deleteMany({ where: { userId: row.userId, id: { not: row.id } } });
    });
  } catch (err) {
    if (err instanceof Invalid) return NextResponse.json({ error: INVALID }, { status: 400 });
    throw err;
  }
  if (mailConfig()) void sendMail({ to: row.user.email, ...passwordChangedEmail(row.user.name) }).then((r) => !r.ok && console.error("password changed email failed:", r.error));
  return NextResponse.json({ ok: true });
}
