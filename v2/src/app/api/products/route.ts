import { NextResponse } from "next/server";
import { z } from "zod";
import { listProducts } from "@/lib/products";

const num = z.coerce.number().finite();
const querySchema = z.object({
  category: z.string().max(100).optional(),
  q: z.string().trim().max(100).optional(),
  minPrice: num.min(0).optional(),
  maxPrice: num.min(0).optional(),
  minRating: num.min(0).max(5).optional(),
  sort: z.enum(["featured", "newest", "price-asc", "price-desc", "rating", "best-selling"]).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(20),
});

export async function GET(req: Request) {
  const raw = Object.fromEntries(new URL(req.url).searchParams.entries());
  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Invalid query" }, { status: 400 });
  const { page, limit, ...rest } = parsed.data;
  const { items, total } = await listProducts({ ...rest, skip: (page - 1) * limit, take: limit });
  return NextResponse.json({ items, total, page, hasMore: page * limit < total });
}
