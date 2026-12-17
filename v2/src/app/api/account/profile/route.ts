export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { normaliseBdMobile } from "@/lib/phone";

const schema = z.object({ name: z.string().trim().min(2, "Enter your name").max(100), phone: z.string().trim().max(20).optional() });

// PATCH /api/account/profile { name, phone? } — the signed-in user's own name and mobile number.
export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid details" }, { status: 400 });
  let phone: string | null = null;
  if (parsed.data.phone) {
    phone = normaliseBdMobile(parsed.data.phone);
    if (!phone) return NextResponse.json({ error: "Enter a valid Bangladesh mobile number (01XXXXXXXXX)." }, { status: 400 });
  }
  await db.user.update({ where: { id }, data: { name: parsed.data.name, phone } });
  return NextResponse.json({ ok: true });
}
