import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { limit } from "@/lib/rate-limit";
import { addressUpdateSchema } from "@/lib/address-input";

// PATCH  /api/account/addresses/[id]  any of { label, name, phone, address, isDefault }
// DELETE /api/account/addresses/[id]
// Both look the address up by id AND the signed-in person, so someone else's id answers 404
// exactly like one that does not exist. Orders already placed keep their own copy of the address.

async function who(req: NextRequest) {
  if (isDemoMode) return { error: NextResponse.json({ error: DEMO_NOTICE }, { status: 503 }) };
  const userId = await getSessionUserId();
  if (!userId) return { error: NextResponse.json({ error: "Sign in first." }, { status: 401 }) };
  const limited = limit(req, "addressWrite", userId);
  if (limited) return { error: limited };
  return { userId };
}

const NOT_FOUND = () => NextResponse.json({ error: "That address does not exist." }, { status: 404 });

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const w = await who(req);
  if ("error" in w) return w.error;
  const { userId } = w;

  const parsed = addressUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { label, name, phone, address, isDefault } = parsed.data;

  const done = await prisma.$transaction(async (tx) => {
    const own = await tx.address.findFirst({ where: { id: params.id, userId }, select: { id: true, isDefault: true } });
    if (!own) return false;
    if (isDefault === true) await tx.address.updateMany({ where: { userId, id: { not: own.id } }, data: { isDefault: false } });
    await tx.address.update({
      where: { id: own.id },
      data: {
        ...(label !== undefined ? { label } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(address !== undefined ? { address } : {}),
        // The default cannot be switched off on its own: make another one the default instead.
        ...(isDefault === true ? { isDefault: true } : {}),
      },
    });
    return true;
  });
  return done ? NextResponse.json({ ok: true }) : NOT_FOUND();
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const w = await who(req);
  if ("error" in w) return w.error;
  const { userId } = w;

  const done = await prisma.$transaction(async (tx) => {
    const own = await tx.address.findFirst({ where: { id: params.id, userId }, select: { id: true, isDefault: true } });
    if (!own) return false;
    await tx.address.delete({ where: { id: own.id } });
    if (own.isDefault) {
      // The newest remaining address becomes the default.
      const next = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { id: true } });
      if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
    }
    return true;
  });
  return done ? NextResponse.json({ ok: true }) : NOT_FOUND();
}
