export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { deleteAccountSchema } from "@/lib/account-deletion";
import { Changed, OpenOrders, eraseCustomer } from "@/lib/account-erase";

// POST /api/account/delete { password | email, confirm: "DELETE" } — customers only; see src/lib/account-deletion.ts.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const limited = limit(req, "accountDelete", String(userId));
  if (limited) return limited;
  const parsed = deleteAccountSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Type DELETE to confirm." }, { status: 400 });

  const user = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true, role: true, email: true, phone: true, seller: { select: { id: true } } } });
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (user.role !== "customer" || user.seller) return NextResponse.json({ error: "Seller and admin accounts cannot be deleted here. Contact support." }, { status: 403 });

  if (user.passwordHash) {
    if (!parsed.data.password || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return NextResponse.json({ error: "That is not your password." }, { status: 400 });
  } else if (parsed.data.email !== user.email.toLowerCase()) {
    return NextResponse.json({ error: "Type your account email to confirm." }, { status: 400 });
  }

  const newHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  try {
    await eraseCustomer(userId, user, newHash);
  } catch (e) {
    if (e instanceof OpenOrders) return NextResponse.json({ error: "You still have an order in progress. Delete your account after it is delivered or cancelled." }, { status: 409 });
    if (e instanceof Changed) return NextResponse.json({ error: "Your account was just changed somewhere else. Try again." }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
