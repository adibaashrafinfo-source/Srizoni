export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getCategoryMenu } from "@/lib/products";

// GET /api/categories/menu — public catalogue data for the header's category menu (cached for 5 minutes).
// max-age matters: without it browsers used the cached copy but asked again in the background on every page.
export async function GET() {
  return NextResponse.json({ categories: await getCategoryMenu() }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600" } });
}
