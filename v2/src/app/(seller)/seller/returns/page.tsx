import Image from "next/image";
import Link from "next/link";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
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
  const tab = (on: boolean) => `rounded-full px-4 py-1.5 text-[13px] font-bold ${on ? "bg-srizoni-navy text-white hover:text-white" : "bg-white text-srizoni-ink ring-1 ring-black/10"}`;
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div><h1 className="text-[24px] font-extrabold text-srizoni-ink">Returns</h1><p className="text-[13px] text-srizoni-muted">Customers ask you first. Reply within 2 days; if you decline, they can ask Srizoni to review. Payouts for these items wait until each return is settled.</p></div>
      <div className="flex gap-2"><Link href="/seller/returns" className={tab(searchParams.show !== "all")}>Needs your action ({needs.length})</Link><Link href="/seller/returns?show=all" className={tab(searchParams.show === "all")}>All returns ({all.length})</Link></div>
      {list.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5 text-sm text-srizoni-muted shadow-sm ring-1 ring-black/5">{searchParams.show === "all" ? "No returns yet." : "Nothing is waiting for you."}</div> : (
        <ul className="space-y-3">
          {list.map((r) => {
            const info = STATUS_INFO[r.status as ReturnStatusKey];
            const img = r.orderItem.product.images[0]?.imageUrl;
            return (
              <li key={r.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 md:p-5">
                <div className="flex gap-3">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-srizoni-bg">{img ? <Image src={img} alt="" fill sizes="64px" className="object-cover" unoptimized /> : null}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><b className="text-[14px]">{r.rma}</b><span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${info.tone}`}>{info.label}</span></div>
                    <p className="line-clamp-1 text-[14px] font-semibold">{r.orderItem.product.title} × {r.quantity}</p>
                    <p className="text-[12px] text-srizoni-muted">{r.user.name} · Order {r.orderItem.order.orderNumber} · <LocalDate value={r.createdAt} /> · {r.resolution === "refund" ? `Refund ${formatPrice(Number(r.refundAmount))}` : "Wants a replacement"}</p>
                  </div>
                </div>
                <p className="mt-3 text-[13px]"><b>{reasonLabel(r.reason)}:</b> {r.details}</p>
                {r.status === "shipped_back" && r.returnTracking ? <p className="mt-2 text-[13px] text-srizoni-muted">Sent back with <b className="text-srizoni-ink">{r.returnCourier}</b> · <span className="font-mono">{r.returnTracking}</span></p> : null}
                {r.status === "escalated" ? <p className="mt-2 rounded-lg bg-srizoni-gold/15 p-2 text-[12px] font-semibold text-srizoni-ink">The customer asked Srizoni to review your decision. You will be told the outcome.</p> : null}
                {r.status === "rejected" ? <p className="mt-2 text-[12px] text-srizoni-muted">You declined this return.</p> : null}
                <div className="mt-3"><SellerReturnActions rma={r.rma} status={r.status} resolution={r.resolution} /></div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
