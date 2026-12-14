import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { limit } from "@/lib/rate-limit";
import { sendMail, mailConfig } from "@/lib/mailer";
import { hashToken, passwordChangedEmail, resetSchema } from "@/lib/password-reset";

// POST /api/account/reset { token, password }
// Sets a new password from an emailed link. The link works once; using it also
// cancels any other outstanding links for the account.
const INVALID = "This link is invalid or has expired. Request a new one.";

class Invalid extends Error {}

export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const limited = limit(req, "resetIp");
  if (limited) return limited;

  const parsed = resetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const f = parsed.error.flatten();
    // A malformed token and an unknown one look the same from outside.
    if (f.fieldErrors.token) return NextResponse.json({ error: INVALID }, { status: 400 });
    return NextResponse.json({ error: f }, { status: 400 });
  }
  const { token, password } = parsed.data;

  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { name: true, email: true } } },
  });
  if (!row || row.usedAt || row.expiresAt.getTime() <= Date.now()) {
    return NextResponse.json({ error: INVALID }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await prisma.$transaction(async (tx) => {
      // Claim the link first. Two submissions of the same link: only one gets count 1.
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Invalid();
      // sessionVersion + 1 ends every sign-in the account already has: whoever held
      // the old password (or a stolen session) is out as soon as it is reset.
      await tx.user.update({ where: { id: row.userId }, data: { passwordHash, sessionVersion: { increment: 1 } } });
      await tx.passwordResetToken.deleteMany({ where: { userId: row.userId, id: { not: row.id } } });
    });
  } catch (err) {
    if (err instanceof Invalid) return NextResponse.json({ error: INVALID }, { status: 400 });
    throw err;
  }

  if (mailConfig()) {
    void sendMail({ to: row.user.email, ...passwordChangedEmail(row.user.name) }).then((r) => {
      if (!r.ok) console.error("password changed email failed:", r.error);
    });
  }
  return NextResponse.json({ ok: true });
}
