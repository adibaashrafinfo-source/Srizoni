import { NextRequest, NextResponse } from "next/server";
import { adminDenied, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { csvCell, parseRangeKey, resolveRange } from "@/lib/report-range";

// GET /api/admin/reports/orders?range=30d -> CSV of every order placed in the range
// (cancelled ones included, marked by Status), for the accountant. Newest first,
// at most 10,000 rows. Text cells that could run as spreadsheet formulas are defused.
const MAX_ROWS = 10_000;

export async function GET(req: NextRequest) {
  const { admin, reason } = await requireAdmin();
  if (!admin) {
    const denied = adminDenied(reason);
    return NextResponse.json({ error: denied.error }, { status: denied.status });
  }
  if (isDemoMode) {
    return NextResponse.json({ error: "Preview mode has no database." }, { status: 409 });
  }

  const key = parseRangeKey(req.nextUrl.searchParams.get("range"));
  const range = resolveRange(key);
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: range.from, lte: range.to } },
    orderBy: { createdAt: "desc" },
    take: MAX_ROWS,
    select: {
      id: true,
      createdAt: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      shippingName: true,
      shippingPhone: true,
      subtotal: true,
      deliveryFee: true,
      discount: true,
      couponCode: true,
      total: true,
    },
  });

  const header = ["Order", "Placed (Bangladesh time)", "Status", "Payment method", "Payment status", "Customer", "Phone", "Subtotal", "Delivery", "Discount", "Coupon", "Total"];
  const lines = [header.map(csvCell).join(",")];
  for (const o of orders) {
    const placed = new Date(o.createdAt.getTime() + 6 * 60 * 60 * 1000).toISOString().replace("T", " ").slice(0, 19);
    lines.push(
      [o.id, placed, o.status, o.paymentMethod, o.paymentStatus, o.shippingName, o.shippingPhone, Number(o.subtotal), Number(o.deliveryFee), Number(o.discount), o.couponCode, Number(o.total)]
        .map(csvCell)
        .join(","),
    );
  }

  return new NextResponse("﻿" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${key}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
