export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { demoCustomer } from "@/lib/demo/db";
import { toTracking, trackingParcels } from "@/lib/tracking";

// GET /api/orders/[orderNumber]/tracking — the live tracking card polls this. Only the owner can read it.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = isDemo ? { user: demoCustomer } : await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Sign in to track your order." }, { status: 401 });
  const o = await db.order.findFirst({
    where: { orderNumber: params.id, userId: session.user.id },
    select: { status: true, courier: true, trackingNumber: true, estimatedDelivery: true, createdAt: true, updatedAt: true, events: { orderBy: { createdAt: "asc" }, select: { status: true, note: true, createdAt: true } }, shipments: trackingParcels },
  });
  if (!o) return NextResponse.json({ error: "That order does not exist." }, { status: 404 });
  return NextResponse.json(toTracking(o), { headers: { "Cache-Control": "no-store" } });
}
