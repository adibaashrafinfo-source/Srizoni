import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { passwordRule } from "@/lib/validation";
import { limit } from "@/lib/rate-limit";

const bodySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(255),
  phone: z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number").optional().or(z.literal("")),
  password: passwordRule,
});

export async function POST(req: Request) {
  const limited = limit(req, "register");
  if (limited) return limited;
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { name, email, phone, password } = parsed.data;
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  const passwordHash = await bcrypt.hash(password, 11);
  await db.user.create({ data: { name, email, phone: phone || null, passwordHash, role: "customer" } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
