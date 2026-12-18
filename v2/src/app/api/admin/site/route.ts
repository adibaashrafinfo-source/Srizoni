export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/guard";
import { resetSiteContent, saveSiteContent, siteContentSchema } from "@/lib/site-content";

export async function PUT(req: Request) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = siteContentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    return NextResponse.json({ error: i ? `${i.path.join(" › ")}: ${i.message}` : "Invalid content" }, { status: 400 });
  }
  await saveSiteContent(parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  await resetSiteContent();
  return NextResponse.json({ ok: true });
}
