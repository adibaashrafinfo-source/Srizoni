import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { isDemo } from "@/lib/demo/mode";
import { demoSuggestCategories } from "@/lib/demo/data";
import { listProducts } from "@/lib/products";

const schema = z.object({ q: z.string().trim().min(2).max(60) });

/** Search-box suggestions: a few matching products and categories. Public, read-only, rate limited. */
export async function GET(req: Request) {
  const limited = limit(req, "suggest");
  if (limited) return limited;
  const parsed = schema.safeParse({ q: new URL(req.url).searchParams.get("q") ?? "" });
  if (!parsed.success) return NextResponse.json({ products: [], categories: [] });
  const q = parsed.data.q;
  const [{ items }, cats] = await Promise.all([
    listProducts({ q, take: 6 }),
    isDemo ? Promise.resolve(demoSuggestCategories(q)) : db.category.findMany({ where: { isActive: true, name: { contains: q } }, take: 3, select: { name: true, slug: true } }),
  ]);
  return NextResponse.json({
    products: items.map((p) => ({ slug: p.slug, title: p.title, image: p.image, price: p.price })),
    categories: cats,
  });
}
