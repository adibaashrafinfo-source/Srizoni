import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { registerSchema } from "@/lib/account-input";
import { limit } from "@/lib/rate-limit";

// POST /api/account/register { name, email, phone?, password }
// Creates a customer account. The role is always CUSTOMER and is never read from the
// body (strict schema), so nobody can sign themselves up as an admin or vendor.
// Stores can apply through /api/vendor/apply instead.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const limited = limit(req, "register");
  if (limited) return limited;

  const parsed = registerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { name, email, phone, password } = parsed.data;

  const taken = { error: { fieldErrors: { email: ["An account with this email already exists. Try logging in."] } } };
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json(taken, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await prisma.user.create({ data: { name, email, phone: phone ?? null, passwordHash, role: "CUSTOMER" } });
  } catch (err) {
    // Two sign-ups with the same email can land between the check above and this write.
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json(taken, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
