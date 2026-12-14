import { NextRequest, NextResponse } from "next/server";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { isDemoMode } from "@/lib/demo";
import { platformSettingsSchema, savePlatformSettings } from "@/lib/platform-settings";

// PUT /api/admin/settings { "pay.bkash.number", "pay.nagad.number", "delivery.freeOver" }
// Saves the shop settings. Storefront copy is a separate API (/api/admin/site).
export async function PUT(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json({ error: "Preview mode has no database. Connect DATABASE_URL to save settings." }, { status: 409 });
  }

  const parsed = platformSettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  await savePlatformSettings(parsed.data);
  return NextResponse.json({ ok: true, settings: parsed.data });
}
