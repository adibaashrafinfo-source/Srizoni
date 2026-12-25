import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import PageHeader from "@/components/dash/PageHeader";
import { EmptyState, FilterTabs } from "@/components/dash/Table";
import { Undo2 } from "lucide-react";
import SellerReturnActions from "@/components/returns/SellerReturnActions";
import { STATUS_INFO, reasonLabel, type ReturnStatusKey } from "@/lib/returns";

export const metadata = { title: "Seller returns" };

export default async function SellerReturns({ searchParams }: { searchParams: { show?: string } }) {
  const { seller } = await requireSeller();
  const all = await db.returnRequest.findMany({
    where: { sellerId: seller.id }, orderBy: { createdAt: "desc" }, take: 100,
    include: { user: { select: { name: true } }, orderItem: { select: { product: { select: { title: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } }, order: { select: { orderNumber: true } } } } },
  });
  const needs = all.filter((r) => r.status === "requested" || r.status === "shipped_back");
  const list = searchParams.show === "all" ? all : needs;
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader title="Returns" description="Customers ask you first. Reply within 2 days; if you decline, they can ask Srizoni to review. Payouts for these items wait until each return is settled." />
      <FilterTabs label="Filter returns" items={[{ key: "todo", label: "Needs your action", href: "/seller/returns", count: needs.length, active: searchParams.show !== "all", alert: true }, { key: "all", label: "All returns", href: "/seller/returns?show=all", count: all.length, active: searchParams.show === "all" }]} />
      {list.length === 0 ? <div className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs"><EmptyState icon={Undo2} title={searchParams.show === "all" ? "No returns yet" : "Nothing is waiting for you"} /></div> : (
        <ul className="space-y-3">
          {list.map((r) => {
            const info = STATUS_INFO[r.status as ReturnStatusKey];
            const img = r.orderItem.product.images[0]?.imageUrl;
            return (
              <li key={r.id} className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 md:p-5">
                <div className="flex gap-3">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{img ? <ProductImage src={img} alt="" sizes="64px" className="object-cover" /> : null}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><b className="text-[14px]">{r.rma}</b><span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${info.tone}`}>{info.label}</span></div>
                    <p className="line-clamp-1 text-[14px] font-semibold">{r.orderItem.product.title} × {r.quantity}</p>
                    <p className="text-[12px] text-dash-muted">{r.user.name} · Order {r.orderItem.order.orderNumber} · <LocalDate value={r.createdAt} /> · {r.resolution === "refund" ? `Refund ${formatPrice(Number(r.refundAmount))}` : "Wants a replacement"}</p>
                  </div>
                </div>
                <p className="mt-3 text-[13px]"><b>{reasonLabel(r.reason)}:</b> {r.details}</p>
                {r.status === "shipped_back" && r.returnTracking ? <p className="mt-2 text-[13px] text-dash-muted">Sent back with <b className="text-dash-ink">{r.returnCourier}</b> · <span className="font-mono">{r.returnTracking}</span></p> : null}
                {r.status === "escalated" ? <p className="mt-2 rounded-lg bg-srizoni-gold/15 p-2 text-[12px] font-semibold text-dash-ink">The customer asked Srizoni to review your decision. You will be told the outcome.</p> : null}
                {r.status === "rejected" ? <p className="mt-2 text-[12px] text-dash-muted">You declined this return.</p> : null}
                <div className="mt-3"><SellerReturnActions rma={r.rma} status={r.status} resolution={r.resolution} /></div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
