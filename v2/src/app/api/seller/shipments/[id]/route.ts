export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { apiSeller } from "@/lib/guard";
import { applyParcelAction, parcelActionSchema } from "@/lib/shipments";

// A seller chooses how their own parcel travels: drop it at a hub, or send it with their own courier.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const seller = await apiSeller();
  if (!seller) return NextResponse.json({ error: "Seller access required" }, { status: 403 });
  const parsed = parcelActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });
  const r = await applyParcelAction(Number(params.id) || -1, parsed.data, { role: "seller", sellerId: seller.id });
  return "ok" in r ? NextResponse.json(r) : NextResponse.json({ error: r.error }, { status: r.code });
}
