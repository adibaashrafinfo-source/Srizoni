export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/guard";
import { applyStockAction, stockActionSchema } from "@/lib/hub-stock";

export async function POST(req: Request) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = stockActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const r = await applyStockAction(parsed.data, admin.name ?? "Admin");
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.code });
}
