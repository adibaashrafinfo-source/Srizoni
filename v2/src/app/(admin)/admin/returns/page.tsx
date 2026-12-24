import Link from "next/link";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import PageHeader from "@/components/dash/PageHeader";
import { EmptyState, FilterTabs } from "@/components/dash/Table";
import { Undo2 } from "lucide-react";
import AdminReturnActions from "@/components/returns/AdminReturnActions";
import { STATUS_INFO, reasonLabel, type ReturnStatusKey } from "@/lib/returns";

export const metadata = { title: "Returns" };

export default async function AdminReturns({ searchParams }: { searchParams: { show?: string } }) {
  await requireAdmin();
  const all = await db.returnRequest.findMany({
    orderBy: { createdAt: "desc" }, take: 150,
    include: { user: { select: { name: true, email: true } }, seller: { select: { shopName: true } }, orderItem: { select: { payoutId: true, product: { select: { title: true } }, order: { select: { orderNumber: true, paymentMethod: true } } } } },
  });
  const todo = all.filter((r) => r.status === "escalated" || r.status === "received");
  const list = searchParams.show === "all" ? all : todo;
  return (
    <div className="space-y-4">
      <PageHeader title="Returns" description="Decide disputes the shopper escalated, and pay refunds once the seller has the item back (or approved a refund without return)." />
      <FilterTabs label="Filter returns" items={[{ key: "todo", label: "Needs you", href: "/admin/returns", count: todo.length, active: searchParams.show !== "all", alert: true }, { key: "all", label: "All", href: "/admin/returns?show=all", count: all.length, active: searchParams.show === "all" }]} />
      {list.length === 0 ? <div className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs"><EmptyState icon={Undo2} title={searchParams.show === "all" ? "No returns yet" : "No disputes or refunds waiting"} text={searchParams.show === "all" ? undefined : "You will see a return here when a shopper escalates it or a seller confirms the item came back."} /></div> : (
        <ul className="space-y-3">
          {list.map((r) => {
            const info = STATUS_INFO[r.status as ReturnStatusKey];
            return (
              <li key={r.id} className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 md:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2"><b>{r.rma}</b><span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${info.tone}`}>{info.label}</span></div>
                  <b className="text-srizoni-orange">{r.resolution === "refund" ? formatPrice(Number(r.refundAmount)) : "Replacement"}</b>
                </div>
                <p className="mt-1 text-[14px] font-semibold">{r.orderItem.product.title} × {r.quantity}</p>
                <p className="text-[12px] text-dash-muted">{r.user.name} ({r.user.email}) → {r.seller.shopName} · Order {r.orderItem.order.orderNumber} ({r.orderItem.order.paymentMethod.toUpperCase()}) · <LocalDate value={r.createdAt} /></p>
                <p className="mt-2 text-[13px]"><b>{reasonLabel(r.reason)}:</b> {r.details}</p>
                {r.sellerNote ? <p className="mt-1 text-[13px]"><b>Seller:</b> {r.sellerNote}</p> : null}
                {r.status === "received" && r.orderItem.payoutId ? <p className="mt-2 rounded-lg bg-srizoni-gold/15 p-2 text-[12px] font-semibold">The seller was already paid for this item: the refund will be taken off their next payout.</p> : null}
                {r.status === "refunded" && r.refundReference ? <p className="mt-1 text-[12px] text-dash-muted">Refunded · {r.refundReference}{r.recoverFromSeller ? ` · ${r.recovered ? "recovered from the seller" : "to recover from the seller"}` : ""}</p> : null}
                <div className="mt-3"><AdminReturnActions rma={r.rma} status={r.status} /></div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
