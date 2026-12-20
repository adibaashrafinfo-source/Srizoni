export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { DELETED_ADDRESS, DELETED_NAME, OPEN_ORDER_STATUSES, deleteAccountSchema, deletedEmail } from "@/lib/account-deletion";

class OpenOrders extends Error {}
class Changed extends Error {}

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
    await db.$transaction(async (tx) => {
      // Take the account first (only if nothing changed since the check), then look for open orders: one placed in between rolls this back.
      const taken = await tx.user.updateMany({
        where: { id: userId, role: "customer", passwordHash: user.passwordHash },
        data: { name: DELETED_NAME, email: deletedEmail(userId), phone: null, passwordHash: newHash, avatarUrl: null, sessionVersion: { increment: 1 } },
      });
      if (taken.count === 0) throw new Changed();
      if ((await tx.order.count({ where: { userId, status: { in: [...OPEN_ORDER_STATUSES] } } })) > 0) throw new OpenOrders();
      await tx.order.updateMany({ where: { userId }, data: { shippingAddress: { fullName: DELETED_NAME, phone: "", district: "", address: DELETED_ADDRESS }, paymentSender: null } });
      const reviewed = await tx.review.findMany({ where: { userId }, select: { productId: true }, distinct: ["productId"] });
      await tx.review.deleteMany({ where: { userId } });
      for (const { productId } of reviewed) {
        const agg = await tx.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
        await tx.product.update({ where: { id: productId }, data: { rating: Number((agg._avg.rating ?? 0).toFixed(2)), reviewCount: agg._count } });
      }
      await tx.address.deleteMany({ where: { userId } });
      // Spin-wheel entries are keyed by the email / phone typed into the wheel, not the account.
      await tx.spinEntry.deleteMany({ where: { contact: { in: [user.email.toLowerCase(), ...(user.phone ? [user.phone] : [])] } } });
      await tx.cartItem.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.contactMessage.deleteMany({ where: { email: user.email } });
    });
  } catch (e) {
    if (e instanceof OpenOrders) return NextResponse.json({ error: "You still have an order in progress. Delete your account after it is delivered or cancelled." }, { status: 409 });
    if (e instanceof Changed) return NextResponse.json({ error: "Your account was just changed somewhere else. Try again." }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
