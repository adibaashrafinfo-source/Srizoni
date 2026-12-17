export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { passwordRule } from "@/lib/validation";

const schema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordRule });

// POST /api/account/password { currentPassword, newPassword } — every other sign-in stops working (sessionVersion bump).
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const limited = limit(req, "passwordChange", String(id));
  if (limited) return limited;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid password" }, { status: 400 });
  const user = await db.user.findUnique({ where: { id }, select: { passwordHash: true } });
  if (!user?.passwordHash) return NextResponse.json({ error: "This account signs in with Google or Facebook; there is no password to change." }, { status: 400 });
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) return NextResponse.json({ error: "Your current password is not correct." }, { status: 400 });
  await db.user.update({ where: { id }, data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10), sessionVersion: { increment: 1 } } });
  return NextResponse.json({ ok: true, signOut: true });
}
