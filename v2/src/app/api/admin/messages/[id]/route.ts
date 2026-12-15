export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = z.object({ handled: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const res = await db.contactMessage.updateMany({ where: { id: Number(params.id) || -1 }, data: { handledAt: parsed.data.handled ? new Date() : null } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Message not found" }, { status: 404 });
}
