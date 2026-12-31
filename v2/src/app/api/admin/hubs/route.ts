export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { hubSchema } from "@/lib/hub-input";

export async function POST(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = hubSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid hub" }, { status: 400 });
  // Two levels only: a sub-hub belongs to a main hub.
  const { parentId } = parsed.data;
  if (parentId && !(await db.hub.findFirst({ where: { id: parentId, parentId: null } }))) return NextResponse.json({ error: "Choose a main hub as the parent." }, { status: 400 });
  const hub = await db.hub.create({ data: { ...parsed.data, phone: parsed.data.phone || null } });
  return NextResponse.json({ id: hub.id }, { status: 201 });
}
