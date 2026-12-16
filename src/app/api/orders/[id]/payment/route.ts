import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isDemoMode, DEMO_NOTICE } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";

// POST /api/orders/[id]/payment  { reference, sender }
// The customer tells us how they paid a bKash/Nagad order: the transaction ID
// and the number they sent from. Admin matches it against the wallet statement
// (PATCH /api/admin/orders/[id]). It never verifies anything by itself.
const bodySchema = z.object({
  reference: z
    .string()
    .trim()
    .min(6, "Enter the transaction ID from the bKash or Nagad message.")
    .max(40)
    .regex(/^[A-Za-z0-9]+$/, "The transaction ID has letters and digits only."),
  sender: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter the mobile number you paid from, like 01712345678."),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  if (isDemoMode) return NextResponse.json({ error: DEMO_NOTICE }, { status: 503 });

  const customerId = await getSessionUserId();
  if (!customerId) {
    return NextResponse.json({ error: "Sign in to update your order." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // 404 for someone else's order, the same as for one that does not exist.
  const order = await prisma.order.findFirst({
    where: { id: params.id, customerId },
    select: { id: true, status: true, paymentMethod: true, paymentStatus: true },
  });
  if (!order) return NextResponse.json({ error: "That order does not exist." }, { status: 404 });

  if (order.paymentMethod === "COD") {
    return NextResponse.json({ error: "Cash on delivery orders are paid when they arrive." }, { status: 400 });
  }
  if (order.status === "CANCELLED") {
    return NextResponse.json({ error: "This order was cancelled." }, { status: 409 });
  }
  if (order.paymentStatus !== "PENDING_VERIFICATION" && order.paymentStatus !== "FAILED") {
    return NextResponse.json({ error: "This payment is already confirmed." }, { status: 409 });
  }

  // One real transaction pays one order: the same ID on a second live order would get it verified twice.
  const reference = parsed.data.reference.toUpperCase();
  const reused = await prisma.order.findFirst({
    where: { paymentReference: reference, id: { not: order.id }, status: { not: "CANCELLED" } },
    select: { id: true },
  });
  if (reused) {
    return NextResponse.json({ error: "That transaction ID is already used on another order. Check the ID in your payment message." }, { status: 409 });
  }

  // A failed payment that is sent again goes back to the verification queue.
  const updated = await prisma.order.updateMany({
    where: { id: order.id, paymentStatus: order.paymentStatus, status: { not: "CANCELLED" } },
    data: {
      paymentReference: parsed.data.reference.toUpperCase(),
      paymentSender: parsed.data.sender.replace(/^\+?88/, ""),
      paymentStatus: "PENDING_VERIFICATION",
    },
  });
  if (updated.count === 0) {
    return NextResponse.json({ error: "This order just changed. Reload and try again." }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
