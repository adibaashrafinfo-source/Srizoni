export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

const bodySchema = z.object({
  productId: z.number().int().positive(),
  dealPrice: z.number().positive().max(10_000_000),
  totalStock: z.number().int().min(1).max(1_000_000),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
});

export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid deal" }, { status: 400 });
  const b = parsed.data;
  const start = new Date(b.startTime), end = new Date(b.endTime);
  if (end <= start) return NextResponse.json({ error: "End time must be after the start time" }, { status: 400 });
  if (end <= new Date()) return NextResponse.json({ error: "End time is already in the past" }, { status: 400 });
  const product = await db.product.findUnique({ where: { id: b.productId } });
  if (!product) return NextResponse.json({ error: "Unknown product" }, { status: 404 });
  const original = Number(product.price);
  if (b.dealPrice >= original) return NextResponse.json({ error: `Deal price must be below the current price (৳${original})` }, { status: 400 });
  const deal = await db.flashDeal.create({ data: { productId: product.id, dealPrice: b.dealPrice, originalPrice: original, totalStock: b.totalStock, startTime: start, endTime: end } });
  return NextResponse.json({ id: deal.id }, { status: 201 });
}
