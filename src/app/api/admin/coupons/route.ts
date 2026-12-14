import { NextRequest, NextResponse } from "next/server";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { couponData, couponInputSchema } from "@/lib/coupon-input";

// POST /api/admin/coupons -> create a coupon. The code is stored upper-case and must be unique.
export async function POST(req: NextRequest) {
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
  const parsed = couponInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const coupon = await prisma.coupon.create({ data: couponData(parsed.data), select: { id: true, code: true } });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: { fieldErrors: { code: ["That code already exists."] } } }, { status: 409 });
    }
    throw err;
  }
}
