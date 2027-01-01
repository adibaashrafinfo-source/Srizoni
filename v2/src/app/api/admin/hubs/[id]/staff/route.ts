export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { staffSchema } from "@/lib/staff-input";

// An admin makes the sign-in of someone who works at this hub. Only new accounts: an existing one is never taken over.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = staffSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const { name, email, phone, password } = parsed.data;
  const hub = await db.hub.findUnique({ where: { id: Number(params.id) || -1 } });
  if (!hub) return NextResponse.json({ error: "That hub does not exist." }, { status: 404 });
  if (await db.user.findFirst({ where: { OR: [{ email }, ...(phone ? [{ phone }] : [])] }, select: { id: true } })) return NextResponse.json({ error: "An account with this email or mobile number already exists." }, { status: 409 });
  try {
    await db.user.create({ data: { name, email, phone, passwordHash: await bcrypt.hash(password, 11), role: "hub_staff", hubId: hub.id } });
  } catch {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
