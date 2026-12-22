export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getCategoryMenu } from "@/lib/products";

// GET /api/categories/menu — public catalogue data for the header's category menu (cached for 5 minutes).
export async function GET() {
  return NextResponse.json({ categories: await getCategoryMenu() }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
