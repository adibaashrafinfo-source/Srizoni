export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { hubSchema } from "@/lib/hub-input";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = hubSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid hub" }, { status: 400 });
  const id = Number(params.id) || -1;
  const hub = await db.hub.findUnique({ where: { id }, select: { id: true, _count: { select: { children: true } } } });
  if (!hub) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { parentId } = parsed.data;
  if (parentId && (parentId === id || hub._count.children > 0 || !(await db.hub.findFirst({ where: { id: parentId, parentId: null } })))) return NextResponse.json({ error: "Choose a main hub as the parent. A hub with sub-hubs stays a main hub." }, { status: 400 });
  await db.hub.update({ where: { id }, data: { ...parsed.data, phone: parsed.data.phone || null } });
  return NextResponse.json({ ok: true });
}
