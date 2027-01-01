export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin, apiHub } from "@/lib/guard";
import { db } from "@/lib/db";

// Finds the product a seller has brought to a hub. For admins and hub staff.
export async function GET(req: Request) {
  if (!(await apiAdmin()) && !(await apiHub())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ products: [] });
  const rows = await db.product.findMany({
    where: { OR: [{ title: { contains: q } }, { sku: { contains: q } }, { seller: { shopName: { contains: q } } }] },
    orderBy: { title: "asc" }, take: 15,
    select: { id: true, title: true, seller: { select: { shopName: true } }, variants: { select: { id: true, variantType: true, variantValue: true }, orderBy: { id: "asc" } } },
  });
  return NextResponse.json({ products: rows.map((p) => ({ id: p.id, title: p.title, shop: p.seller?.shopName ?? "Srizoni", variants: (p.variants ?? []).map((v) => ({ id: v.id, type: v.variantType, name: v.variantValue })) })) });
}
