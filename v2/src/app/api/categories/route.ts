export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { listTopCategories } from "@/lib/products";

export async function GET() {
  return NextResponse.json({ categories: await listTopCategories() });
}
