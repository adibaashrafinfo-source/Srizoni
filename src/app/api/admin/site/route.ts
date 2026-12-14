import { NextRequest, NextResponse } from "next/server";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { isDemoMode } from "@/lib/demo";
import { loadSiteContent, saveSiteContent, siteContentSchema } from "@/lib/site";

// GET /api/admin/site -> every setting and every link, including inactive ones.
export async function GET() {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  return NextResponse.json(await loadSiteContent({ includeInactive: true }));
}

// PUT /api/admin/site  { settings: {...}, links: [...] }  — replaces all storefront copy.
export async function PUT(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json(
      { error: "Preview mode has no database. Connect DATABASE_URL to save content." },
      { status: 409 },
    );
  }

  const body = await req.json().catch(() => null);
  if (body === null) {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }
  const parsed = siteContentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  await saveSiteContent(parsed.data);
  return NextResponse.json({ ok: true });
}
