export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { apiAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { staffPassword } from "@/lib/staff-input";

const find = (id: string) => ({ id: Number(id) || -1, role: "hub_staff" as const });

// New password for a hub staff member: every sign-in made with the old one stops.
export async function PATCH(req: Request, { params }: { params: { userId: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = z.object({ password: staffPassword }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form" }, { status: 400 });
  const res = await db.user.updateMany({ where: find(params.userId), data: { passwordHash: await bcrypt.hash(parsed.data.password, 11), sessionVersion: { increment: 1 } } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

// Removing access: signed out everywhere, no password, no hub. The name stays on the records they made.
export async function DELETE(_req: Request, { params }: { params: { userId: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const res = await db.user.updateMany({ where: find(params.userId), data: { role: "customer", hubId: null, passwordHash: null, sessionVersion: { increment: 1 } } });
  return res.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
