import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";

// PATCH  /api/admin/messages/[id] { handled: boolean }  marks a Contact-form message dealt with, or open again.
// DELETE /api/admin/messages/[id]                       removes it for good.
const schema = z.object({ handled: z.boolean() }).strict();

async function guard() {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) return NextResponse.json({ error: "Preview mode has no database." }, { status: 409 });
  return null;
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await guard();
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const result = await prisma.contactMessage.updateMany({ where: { id: params.id }, data: { handledAt: parsed.data.handled ? new Date() : null } });
  if (result.count === 0) return NextResponse.json({ error: "That message does not exist." }, { status: 404 });
  return NextResponse.json({ ok: true, handled: parsed.data.handled });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const denied = await guard();
  if (denied) return denied;
  const result = await prisma.contactMessage.deleteMany({ where: { id: params.id } });
  if (result.count === 0) return NextResponse.json({ error: "That message does not exist." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
