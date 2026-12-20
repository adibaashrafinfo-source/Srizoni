export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { addressSchema } from "@/lib/address";

async function owner(req: Request, id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { error: NextResponse.json({ error: "Sign in to manage your addresses." }, { status: 401 }) };
  const limited = limit(req, "addressWrite", String(session.user.id));
  if (limited) return { error: limited };
  // 404 for someone else's address, the same as for one that does not exist.
  const found = await db.address.findFirst({ where: { id: Number(id) || -1, userId: session.user.id }, select: { id: true, isDefault: true } });
  if (!found) return { error: NextResponse.json({ error: "That address does not exist." }, { status: 404 }) };
  return { userId: session.user.id, found };
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const o = await owner(req, params.id);
  if (o.error) return o.error;
  const parsed = addressSchema.partial().safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid address" }, { status: 400 });
  const { userId, found } = o;
  await db.$transaction(async (tx) => {
    if (parsed.data.isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    // The default cannot be un-set directly; make another address the default instead.
    const data = { ...parsed.data, ...(found.isDefault && parsed.data.isDefault === false ? { isDefault: true } : {}) };
    await tx.address.update({ where: { id: found.id }, data });
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const o = await owner(req, params.id);
  if (o.error) return o.error;
  const { userId, found } = o;
  await db.$transaction(async (tx) => {
    await tx.address.delete({ where: { id: found.id } });
    if (found.isDefault) {
      const next = await tx.address.findFirst({ where: { userId }, orderBy: { id: "desc" }, select: { id: true } }); // the newest remaining one
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
  });
  return NextResponse.json({ ok: true });
}
