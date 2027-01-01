export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiHub } from "@/lib/guard";
import { applyStockAction, stockActionSchema } from "@/lib/hub-stock";

// Hub staff count goods in and out of their own hub only: whatever hub the request names, it is theirs.
export async function POST(req: Request) {
  const staff = await apiHub();
  if (!staff) return NextResponse.json({ error: "Hub staff access required" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const parsed = stockActionSchema.safeParse(body && typeof body === "object" ? { ...body, hubId: staff.hub.id } : body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const r = await applyStockAction(parsed.data, staff.user.name);
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.code });
}
