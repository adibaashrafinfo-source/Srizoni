export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiHub } from "@/lib/guard";
import { applyParcelAction, parcelActionSchema } from "@/lib/shipments";

// Hub staff move the parcels of their own hub along; the rules are in lib/shipments.ts.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const staff = await apiHub();
  if (!staff) return NextResponse.json({ error: "Hub staff access required" }, { status: 403 });
  const parsed = parcelActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  const r = await applyParcelAction(Number(params.id) || -1, parsed.data, { role: "hub", hubId: staff.hub.id }, staff.user.name);
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.code });
}
