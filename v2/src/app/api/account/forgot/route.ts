export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RULES, consume, limit } from "@/lib/rate-limit";
import { sendMail } from "@/lib/mailer";
import { RESET_TTL_MS, forgotSchema, newResetToken, resetEmail, resetEmailAvailable, resetLink } from "@/lib/password-reset";

// POST /api/account/forgot { email }
// The answer is the same whether or not the address has an account, so this cannot be used to find out who has one.
export async function POST(req: Request) {
  const limited = limit(req, "forgotIp");
  if (limited) return limited;
  const parsed = forgotSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Enter a valid email." }, { status: 400 });
  const { email } = parsed.data;
  // "Mail is not set up" is the site's own state, not something about this email, so it may be said out loud.
  if (!resetEmailAvailable()) return NextResponse.json({ error: "Password reset by email is not available yet. Please contact support to reset your password." }, { status: 503 });

  const ok = NextResponse.json({ ok: true });
  if (!consume("forgot-email", email, RULES.forgotEmail).ok) return ok;
  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, email: true, passwordHash: true } });
  if (!user) return ok;

  const { token, hash } = newResetToken();
  const now = Date.now();
  await db.$transaction([
    db.passwordResetToken.deleteMany({ where: { userId: user.id } }), // only the newest link works
    db.passwordResetToken.create({ data: { userId: user.id, tokenHash: hash, expiresAt: new Date(now + RESET_TTL_MS) } }),
    db.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date(now - 24 * 3600_000) } } }),
  ]);
  const link = resetLink(token);
  if (link) {
    // Not awaited: the answer must not reveal how long the mail server takes.
    void sendMail({ to: user.email, ...resetEmail(user.name, link) }).then((r) => {
      if (!r.ok) console.error("password reset email failed:", r.error);
    });
  }
  return ok;
}
