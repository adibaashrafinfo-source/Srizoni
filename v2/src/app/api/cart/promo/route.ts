export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { applyPromo } from "@/lib/pricing";

const bodySchema = z.object({ code: z.string().trim().min(1).max(50), subtotal: z.number().min(0).max(10_000_000) });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a promo code" }, { status: 400 });
  const promo = await db.promoCode.findUnique({ where: { code: parsed.data.code.toUpperCase() } });
  const result = applyPromo(promo, parsed.data.subtotal);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 422 });
  return NextResponse.json({ code: result.code, discount: result.discount, freeShipping: result.freeShipping });
}
