export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { limit } from "@/lib/rate-limit";
import { MAX_ADDRESSES, addressSchema } from "@/lib/address";

const select = { id: true, label: true, fullName: true, phone: true, division: true, district: true, address: true, isDefault: true } as const;

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ addresses: [] });
  const addresses = await db.address.findMany({ where: { userId: session.user.id }, orderBy: [{ isDefault: "desc" }, { id: "asc" }], select });
  return NextResponse.json({ addresses });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to save an address." }, { status: 401 });
  const limited = limit(req, "addressWrite", String(session.user.id));
  if (limited) return limited;
  const parsed = addressSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid address" }, { status: 400 });
  const userId = session.user.id;

  const created = await db.$transaction(async (tx) => {
    const count = await tx.address.count({ where: { userId } });
    if (count >= MAX_ADDRESSES) return null;
    // The first address is always the default.
    const makeDefault = count === 0 || parsed.data.isDefault === true;
    if (makeDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({ data: { ...parsed.data, userId, isDefault: makeDefault }, select });
  });
  if (!created) return NextResponse.json({ error: `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.` }, { status: 409 });
  return NextResponse.json({ address: created }, { status: 201 });
}
