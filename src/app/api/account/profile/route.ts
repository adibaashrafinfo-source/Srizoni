import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { profileSchema } from "@/lib/account-input";

// PATCH /api/account/profile { name, phone? } — the signed-in person's own name and phone.
// The account comes from the session. Email and role cannot be changed here.
export async function PATCH(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const result = await prisma.user.updateMany({
    where: { id: userId },
    data: { name: parsed.data.name, phone: parsed.data.phone ?? null },
  });
  if (result.count === 0) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
