export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSeller } from "@/lib/guard";
import { db } from "@/lib/db";

const patchSchema = z.object({ isActive: z.boolean().optional(), stockQuantity: z.number().int().min(0).max(1_000_000).optional(), price: z.number().positive().max(10_000_000).optional() });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const seller = await apiSeller();
  if (!seller) return NextResponse.json({ error: "Seller access required" }, { status: 403 });
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  const id = Number(params.id) || -1;
  const data: typeof parsed.data & { discountPercent?: number } = { ...parsed.data };
  if (data.price !== undefined) {
    // Keep the shown discount in step with the new price (cards prefer the stored discountPercent).
    const current = await db.product.findFirst({ where: { id, sellerId: seller.id }, select: { originalPrice: true } });
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const original = Number(current.originalPrice);
    if (data.price > original) return NextResponse.json({ error: `Price cannot be above the original price (৳${original})` }, { status: 400 });
    data.discountPercent = original > 0 ? Math.round(((original - data.price) / original) * 100) : 0;
  }
  // Scoped by sellerId: a seller can never touch another shop's product.
  const res = await db.product.updateMany({ where: { id, sellerId: seller.id }, data });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
