export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiAdmin } from "@/lib/guard";
import { applyParcelAction, parcelActionSchema } from "@/lib/shipments";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!(await apiAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const parsed = parcelActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  const r = await applyParcelAction(Number(params.id) || -1, parsed.data, "admin");
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.code });
}
