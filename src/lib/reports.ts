import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toMinor } from "@/lib/money";
import { bucketByDay, type ReportRange } from "@/lib/report-range";

/**
 * Admin report figures (UI-13). One definition of "sales" for the whole page:
 * an order that is not CANCELLED, placed inside the range. That is the same rule
 * the dashboard's GMV uses, so the two never disagree. Money is summed by the
 * database (exact Decimal) and converted to integer minor units once, here.
 */

export type ReportData = Awaited<ReturnType<typeof loadReport>>;

const minor = (v: unknown) => toMinor(v ?? 0);

export async function loadReport(range: ReportRange) {
  const inRange: Prisma.OrderWhereInput = { createdAt: { gte: range.from, lte: range.to } };
  const live: Prisma.OrderWhereInput = { ...inRange, status: { not: "CANCELLED" } };

  const [totals, chartRows, byStatus, byMethod, topItems, byVendor, byCoupon, commission] = await Promise.all([
    prisma.order.aggregate({
      where: live,
      _count: { _all: true },
      _sum: { total: true, subtotal: true, deliveryFee: true, discount: true },
    }),
    prisma.order.findMany({ where: live, select: { createdAt: true, total: true } }),
    prisma.order.groupBy({ by: ["status"], where: inRange, _count: { _all: true }, _sum: { total: true } }),
    prisma.order.groupBy({ by: ["paymentMethod"], where: live, _count: { _all: true }, _sum: { total: true } }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: live },
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { lineTotal: "desc" } },
      take: 10,
    }),
    prisma.orderItem.groupBy({
      by: ["vendorId"],
      where: { order: live },
      _sum: { quantity: true, lineTotal: true, commissionAmt: true, vendorPayable: true },
      orderBy: { _sum: { lineTotal: "desc" } },
      take: 50,
    }),
    prisma.order.groupBy({
      by: ["couponCode"],
      where: { ...live, couponCode: { not: null } },
      _count: { _all: true },
      _sum: { discount: true },
      orderBy: { _sum: { discount: "desc" } },
      take: 10,
    }),
    prisma.orderItem.aggregate({ where: { order: live }, _sum: { commissionAmt: true } }),
  ]);

  const [products, vendors] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: topItems.map((i) => i.productId) } },
      select: { id: true, title: true, slug: true, vendor: { select: { storeName: true } } },
    }),
    prisma.vendor.findMany({ where: { id: { in: byVendor.map((v) => v.vendorId) } }, select: { id: true, storeName: true } }),
  ]);
  const productById = new Map(products.map((p) => [p.id, p]));
  const vendorById = new Map(vendors.map((v) => [v.id, v.storeName]));

  const orderCount = totals._count._all;
  const salesMinor = minor(totals._sum.total);

  return {
    orderCount,
    salesMinor,
    deliveryMinor: minor(totals._sum.deliveryFee),
    discountMinor: minor(totals._sum.discount),
    commissionMinor: minor(commission._sum.commissionAmt),
    averageMinor: orderCount > 0 ? Math.round(salesMinor / orderCount) : 0,
    daily: bucketByDay(
      chartRows.map((r) => ({ createdAt: r.createdAt, minor: toMinor(r.total) })),
      range.days,
    ),
    byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all, totalMinor: minor(s._sum.total) })),
    byMethod: byMethod.map((m) => ({ method: m.paymentMethod, count: m._count._all, totalMinor: minor(m._sum.total) })),
    topProducts: topItems.map((i) => {
      const p = productById.get(i.productId);
      return {
        productId: i.productId,
        title: p?.title ?? "Deleted product",
        slug: p?.slug ?? null,
        store: p?.vendor.storeName ?? "",
        units: i._sum.quantity ?? 0,
        salesMinor: minor(i._sum.lineTotal),
      };
    }),
    vendors: byVendor.map((v) => ({
      vendorId: v.vendorId,
      store: vendorById.get(v.vendorId) ?? "Unknown store",
      units: v._sum.quantity ?? 0,
      salesMinor: minor(v._sum.lineTotal),
      commissionMinor: minor(v._sum.commissionAmt),
      payableMinor: minor(v._sum.vendorPayable),
    })),
    coupons: byCoupon.map((c) => ({ code: c.couponCode ?? "", count: c._count._all, discountMinor: minor(c._sum.discount) })),
  };
}
