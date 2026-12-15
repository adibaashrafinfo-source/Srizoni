import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { limit } from "@/lib/rate-limit";
import { MAX_ADDRESSES, addressCreateSchema } from "@/lib/address-input";

class Full extends Error {}

// POST /api/account/addresses { label?, name, phone, address, isDefault? }
// Saves a delivery address for the signed-in person (the account comes from the session).
// The first address saved is the default. Saving an address that is already saved changes
// nothing and answers 200, so ticking "save this address" at every checkout is harmless.
export async function POST(req: NextRequest) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const limited = limit(req, "addressWrite", userId);
  if (limited) return limited;

  const parsed = addressCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { label, name, phone, address, isDefault } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const mine = await tx.address.findMany({ where: { userId }, select: { id: true, name: true, phone: true, address: true } });
      const same = mine.find((a) => a.name === name && a.phone === phone && a.address === address);
      if (same) return { id: same.id, created: false };
      if (mine.length >= MAX_ADDRESSES) throw new Full();
      const makeDefault = mine.length === 0 || isDefault === true;
      if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      const row = await tx.address.create({ data: { userId, label: label ?? null, name, phone, address, isDefault: makeDefault } });
      return { id: row.id, created: true };
    });
    return NextResponse.json({ ok: true, id: result.id }, { status: result.created ? 201 : 200 });
  } catch (e) {
    if (e instanceof Full) {
      return NextResponse.json({ error: `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.` }, { status: 409 });
    }
    throw e;
  }
}
