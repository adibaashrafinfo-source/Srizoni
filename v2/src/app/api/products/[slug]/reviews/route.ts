export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { listReviews, type ReviewSort } from "@/lib/products";

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const product = await db.product.findUnique({ where: { slug: params.slug }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const page = Math.max(1, Number(new URL(req.url).searchParams.get("page")) || 1);
  const sp = new URL(req.url).searchParams;
  const stars = Number(sp.get("stars"));
  const sort = ["newest", "highest", "lowest", "helpful"].includes(sp.get("sort") ?? "") ? (sp.get("sort") as ReviewSort) : "newest";
  return NextResponse.json({ reviews: await listReviews(product.id, (page - 1) * 10, 10, { stars: stars >= 1 && stars <= 5 ? Math.trunc(stars) : undefined, sort }) });
}

const bodySchema = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(2000).optional() });

export async function POST(req: Request, { params }: { params: { slug: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to write a review" }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Rating must be 1–5" }, { status: 400 });
  const product = await db.product.findUnique({ where: { slug: params.slug }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  // Only buyers who actually ordered the item can review it.
  const bought = await db.orderItem.findFirst({ where: { productId: product.id, order: { userId: session.user.id, status: { not: "cancelled" } } }, select: { id: true } });
  if (!bought) return NextResponse.json({ error: "Only customers who bought this item can review it" }, { status: 403 });
  const already = await db.review.findFirst({ where: { productId: product.id, userId: session.user.id }, select: { id: true } });
  if (already) return NextResponse.json({ error: "You already reviewed this product" }, { status: 409 });

  await db.$transaction(async (tx) => {
    await tx.review.create({ data: { productId: product.id, userId: session.user.id!, rating: parsed.data.rating, comment: parsed.data.comment || null } });
    const agg = await tx.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: { _all: true } });
    await tx.product.update({ where: { id: product.id }, data: { rating: Number((agg._avg.rating ?? 0).toFixed(2)), reviewCount: agg._count._all } });
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
