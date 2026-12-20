export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

const bodySchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Code: 3–30 letters, digits, - or _"),
    discountType: z.enum(["percentage", "fixed", "free_shipping"]),
    discountValue: z.number().min(0).max(1_000_000),
    minOrderAmount: z.number().min(0).max(10_000_000).default(0),
    maxUses: z.number().int().positive().max(1_000_000).nullable().optional(),
    expiresAt: z.string().datetime().nullable().optional(),
  })
  .refine((b) => b.discountType !== "percentage" || b.discountValue <= 90, { message: "Percentage discount cannot exceed 90%" })
  .refine((b) => b.discountType === "free_shipping" || b.discountValue > 0, { message: "Enter a discount value above 0" });

export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid promo" }, { status: 400 });
  const b = parsed.data;
  if (await db.promoCode.findUnique({ where: { code: b.code } })) return NextResponse.json({ error: "That code already exists" }, { status: 409 });
  const row = await db.promoCode.create({ data: { code: b.code, discountType: b.discountType, discountValue: b.discountType === "free_shipping" ? 0 : b.discountValue, minOrderAmount: b.minOrderAmount, maxUses: b.maxUses ?? null, expiresAt: b.expiresAt ? new Date(b.expiresAt) : null } });
  return NextResponse.json({ id: row.id }, { status: 201 });
}
