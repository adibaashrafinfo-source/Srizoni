export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { passwordRule } from "@/lib/validation";
import { limit } from "@/lib/rate-limit";
import { slugify } from "@/lib/slug";

const bodySchema = z.object({
  shopName: z.string().trim().min(3).max(100),
  businessCategory: z.string().trim().min(2).max(100),
  businessAddress: z.string().trim().min(5).max(500),
  description: z.string().trim().max(1000).optional(),
  // Only needed when the applicant is not already signed in
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email().max(255).optional(),
  phone: z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number").optional(),
  password: passwordRule.optional(),
});

export async function POST(req: Request) {
  const limited = limit(req, "vendorApply");
  if (limited) return limited;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const b = parsed.data;
  const session = await getServerSession(authOptions);

  let userId = session?.user?.id;
  if (!userId) {
    if (!b.name || !b.email || !b.password) return NextResponse.json({ error: "Name, email and password are required" }, { status: 400 });
    if (await db.user.findUnique({ where: { email: b.email } })) return NextResponse.json({ error: "An account with this email already exists. Sign in first, then apply." }, { status: 409 });
    const user = await db.user.create({ data: { name: b.name, email: b.email, phone: b.phone ?? null, passwordHash: await bcrypt.hash(b.password, 11), role: "customer" } });
    userId = user.id;
  }
  if (await db.seller.findUnique({ where: { userId } })) return NextResponse.json({ error: "You already have a seller application" }, { status: 409 });

  let shopSlug = slugify(b.shopName) || `shop-${userId}`;
  if (await db.seller.findUnique({ where: { shopSlug } })) shopSlug = `${shopSlug}-${userId}`;
  // Seller login/listing stays blocked until an admin approves (status pending). Role flips to seller on approval.
  await db.seller.create({ data: { userId, shopName: b.shopName, shopSlug, description: b.description || null, businessCategory: b.businessCategory, businessAddress: b.businessAddress, status: "pending" } });
  return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
}
