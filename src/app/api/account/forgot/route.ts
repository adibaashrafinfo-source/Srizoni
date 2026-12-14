import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { RULES, consume, limit } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mailer";
import { RESET_TTL_MS, forgotSchema, newResetToken, resetEmail, resetEmailAvailable, resetLink } from "@/lib/password-reset";

// POST /api/account/forgot { email }
// Emails a one-time reset link. The answer is the same whether or not the address
// belongs to an account, so this cannot be used to find out who has one. The only
// difference visible from outside is that real accounts get an email.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const limited = limit(req, "forgotIp");
  if (limited) return limited;

  const parsed = forgotSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { email } = parsed.data;

  // Not set up is the site's own state, not something about this email, so it can be said out loud.
  if (!resetEmailAvailable()) {
    return NextResponse.json(
      { error: "Password reset by email is not available yet. Please contact support to reset your password." },
      { status: 503 },
    );
  }

  const ok = NextResponse.json({ ok: true });

  // Per-account cap, answered the same as success so it cannot be probed either.
  if (!consume("forgot-email", email, RULES.forgotEmail).ok) return ok;

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, email: true } });
  if (!user) return ok;

  const { token, hash } = newResetToken();
  const now = Date.now();
  await prisma.$transaction([
    // Only the newest link works.
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: hash, expiresAt: new Date(now + RESET_TTL_MS) } }),
    // Housekeeping: other people's long-dead tokens.
    prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date(now - 24 * 3600_000) } } }),
  ]);

  const link = resetLink(token);
  if (link) {
    // Not awaited: the answer must not wait for (or reveal how long) the mail server takes.
    void sendMail({ to: user.email, ...resetEmail(user.name, link) }).then((r) => {
      if (!r.ok) console.error("password reset email failed:", r.error);
    });
  }
  return ok;
}
