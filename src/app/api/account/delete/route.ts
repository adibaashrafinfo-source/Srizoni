import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { limit } from "@/lib/rate-limit";
import { DELETED_ADDRESS, DELETED_NAME, OPEN_ORDER_STATUSES, deleteAccountSchema, deletedEmail } from "@/lib/account-deletion";

class OpenOrders extends Error {}
class Changed extends Error {}

// POST /api/account/delete { password, confirm: "DELETE" }
// Customer accounts only. Needs the current password, so someone who finds a signed-in
// browser cannot erase the account. Refused while an order is still open (so a parcel
// or a payment is never left without a person to reach). See src/lib/account-deletion.ts
// for what is removed and what stays. Every sign-in the account has stops working.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const limited = limit(req, "accountDelete", userId);
  if (limited) return limited;

  const parsed = deleteAccountSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true, role: true, email: true } });
  if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Store and admin accounts cannot be deleted here. Contact support." }, { status: 403 });
  }
  if (!(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json({ error: { fieldErrors: { password: ["That is not your password."] } } }, { status: 400 });
  }

  const newHash = await bcrypt.hash(randomBytes(32).toString("hex"), 10);
  try {
    await prisma.$transaction(async (tx) => {
      // Take the account first (only if nothing changed since the password check), then
      // look for open orders: an order placed in between makes this roll back.
      const taken = await tx.user.updateMany({
        where: { id: userId, role: "CUSTOMER", passwordHash: user.passwordHash },
        data: { name: DELETED_NAME, email: deletedEmail(userId), phone: null, passwordHash: newHash, sessionVersion: { increment: 1 } },
      });
      if (taken.count === 0) throw new Changed();
      const open = await tx.order.count({ where: { customerId: userId, status: { in: OPEN_ORDER_STATUSES } } });
      if (open > 0) throw new OpenOrders();
      await tx.order.updateMany({
        where: { customerId: userId },
        data: { shippingName: DELETED_NAME, shippingPhone: "", shippingAddress: DELETED_ADDRESS, paymentSender: null },
      });
      await tx.review.deleteMany({ where: { customerId: userId } });
      await tx.address.deleteMany({ where: { userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      // Contact-form messages they sent from this address.
      await tx.contactMessage.deleteMany({ where: { email: user.email } });
    });
  } catch (e) {
    if (e instanceof OpenOrders) {
      return NextResponse.json(
        { error: "You still have an order in progress. Delete your account after it is delivered or cancelled." },
        { status: 409 },
      );
    }
    if (e instanceof Changed) {
      return NextResponse.json({ error: "Your account was just changed somewhere else. Try again." }, { status: 409 });
    }
    throw e;
  }
  return NextResponse.json({ ok: true });
}
