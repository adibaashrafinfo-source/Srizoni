import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { couponData, couponInputSchema } from "@/lib/coupon-input";

// PATCH /api/admin/coupons/[id]
//   { isActive: boolean }        -> switch the coupon on or off (nothing else changes)
//   { ...full coupon fields }    -> replace its settings
// A coupon is never deleted: orders and carts point at it. Switch it off instead.
// Two guards keep the history honest, both enforced inside the UPDATE itself so
// a checkout that redeems the coupon at the same moment cannot slip past them:
//   - the code cannot change once the coupon has been used;
//   - the usage limit cannot drop below the number of times it has been used.
const toggleSchema = z.object({ isActive: z.boolean() }).strict();

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json(
      { error: "Preview mode has no database. Connect DATABASE_URL to save coupons." },
      { status: 409 },
    );
  }

  const body = await req.json().catch(() => null);
  if (body === null || typeof body !== "object") {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const coupon = await prisma.coupon.findUnique({ where: { id: params.id }, select: { id: true, code: true } });
  if (!coupon) return NextResponse.json({ error: "That coupon does not exist." }, { status: 404 });

  if ("isActive" in body && Object.keys(body).length === 1) {
    const toggle = toggleSchema.safeParse(body);
    if (!toggle.success) return NextResponse.json({ error: toggle.error.flatten() }, { status: 400 });
    await prisma.coupon.update({ where: { id: coupon.id }, data: { isActive: toggle.data.isActive } });
    return NextResponse.json({ ok: true, isActive: toggle.data.isActive });
  }

  const parsed = couponInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = couponData(parsed.data);

  try {
    const result = await prisma.coupon.updateMany({
      where: {
        id: coupon.id,
        // Same code, or a code change on a coupon nobody has redeemed yet.
        ...(data.code === coupon.code ? {} : { usedCount: 0 }),
        ...(data.usageLimit !== null ? { usedCount: data.code === coupon.code ? { lte: data.usageLimit } : 0 } : {}),
      },
      data,
    });
    if (result.count === 0) {
      const now = await prisma.coupon.findUnique({ where: { id: coupon.id }, select: { usedCount: true, code: true } });
      if (!now) return NextResponse.json({ error: "That coupon does not exist." }, { status: 404 });
      if (data.code !== now.code && now.usedCount > 0) {
        return NextResponse.json(
          { error: { fieldErrors: { code: ["This coupon has been used, so its code cannot change. Make a new coupon instead."] } } },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: { fieldErrors: { usageLimit: [`It has already been used ${now.usedCount} times; the limit cannot be lower.`] } } },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: { fieldErrors: { code: ["That code already exists."] } } }, { status: 409 });
    }
    throw err;
  }
}
