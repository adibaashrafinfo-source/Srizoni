import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";

// PATCH /api/admin/reviews/[id] { isHidden: boolean }
// Hides a review from the storefront (and from ratings) or shows it again. Nothing
// is deleted, so a hide can always be undone.
const schema = z.object({ isHidden: z.boolean() }).strict();

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json({ error: "Preview mode has no database." }, { status: 409 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const result = await prisma.review.updateMany({ where: { id: params.id }, data: { isHidden: parsed.data.isHidden } });
  if (result.count === 0) return NextResponse.json({ error: "That review does not exist." }, { status: 404 });
  return NextResponse.json({ ok: true, isHidden: parsed.data.isHidden });
}
