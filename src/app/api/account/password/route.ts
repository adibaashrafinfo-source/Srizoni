import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { passwordChangeSchema } from "@/lib/account-input";
import { limit } from "@/lib/rate-limit";

// POST /api/account/password { currentPassword, newPassword }
// Works for any signed-in role. The current password is required, so someone who
// finds a signed-in browser cannot lock the owner out. The update only applies if
// the stored hash is still the one that was checked, so two simultaneous changes
// cannot both succeed against the same old password. Every sign-in the account
// has (other devices too) stops working, so the person signs in again with the new one.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const limited = limit(req, "passwordChange", userId);
  if (limited) return limited;

  const parsed = passwordChangeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { currentPassword, newPassword } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: { fieldErrors: { currentPassword: ["That is not your current password."] } } }, { status: 400 });
  }

  const result = await prisma.user.updateMany({
    where: { id: userId, passwordHash: user.passwordHash },
    // Raising sessionVersion signs this account out everywhere, this browser included.
    data: { passwordHash: await bcrypt.hash(newPassword, 10), sessionVersion: { increment: 1 } },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Your password was just changed somewhere else. Try again." }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
