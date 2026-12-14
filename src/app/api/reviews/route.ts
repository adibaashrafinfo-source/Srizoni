import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { limit } from "@/lib/rate-limit";
import { hasReceivedProduct, reviewInputSchema } from "@/lib/reviews";

// POST /api/reviews { productId, rating, comment? }
//   Writes the signed-in customer's review of a product they have received, or
//   replaces it if they already wrote one. The customer comes from the session,
//   never from the body.
// DELETE /api/reviews?productId=...  removes the signed-in customer's own review.

const PREVIEW = "Preview mode has no database, so reviews cannot be saved.";

export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: PREVIEW }, { status: 409 });
  const customerId = await getSessionUserId();
  if (!customerId) return NextResponse.json({ error: "Sign in to write a review." }, { status: 401 });
  const limited = limit(req, "review", customerId);
  if (limited) return limited;

  const parsed = reviewInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { productId, rating, comment } = parsed.data;

  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "That product does not exist." }, { status: 404 });

  if (!(await hasReceivedProduct(customerId, productId))) {
    return NextResponse.json(
      { error: "You can review a product once an order containing it has been delivered." },
      { status: 403 },
    );
  }

  const existing = await prisma.review.findUnique({
    where: { productId_customerId: { productId, customerId } },
    select: { id: true },
  });
  // Prisma's upsert is not atomic: two simultaneous first posts can both try to
  // create, and the unique pair (productId, customerId) rejects the second. That
  // loser is then just an edit, so it retries as an update.
  const select = { id: true, rating: true } as const;
  const edit = { rating, comment: comment ?? null, editedAt: new Date() };
  let review;
  let created = false;
  try {
    if (existing) throw Object.assign(new Error("exists"), { code: "P2002" });
    review = await prisma.review.create({ data: { productId, customerId, rating, comment: comment ?? null }, select });
    created = true;
  } catch (err) {
    if ((err as { code?: string }).code !== "P2002") throw err;
    // isHidden is not touched: a review an admin hid stays hidden after an edit.
    review = await prisma.review.update({
      where: { productId_customerId: { productId, customerId } },
      data: edit,
      select,
    });
  }
  return NextResponse.json({ review }, { status: created ? 201 : 200 });
}

export async function DELETE(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: PREVIEW }, { status: 409 });
  const customerId = await getSessionUserId();
  if (!customerId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "productId is required." }, { status: 400 });

  const result = await prisma.review.deleteMany({ where: { productId, customerId } });
  if (result.count === 0) return NextResponse.json({ error: "You have no review of this product." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
