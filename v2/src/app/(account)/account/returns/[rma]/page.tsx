import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import ReturnActions from "@/components/returns/ReturnActions";
import ReturnTimeline, { ReturnSteps } from "@/components/returns/ReturnTimeline";
import { STATUS_INFO, reasonLabel, type ReturnStatusKey } from "@/lib/returns";

export const metadata = { title: "Return" };

export default async function ReturnDetailPage({ params }: { params: { rma: string } }) {
  const user = await requireUser();
  const r = await db.returnRequest.findFirst({
    where: { rma: params.rma, userId: user.id },
    include: { events: { orderBy: { createdAt: "asc" } }, seller: { select: { shopName: true } }, orderItem: { select: { quantity: true, product: { select: { title: true, slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } }, order: { select: { orderNumber: true } } } } },
  });
  if (!r) notFound();
  const info = STATUS_INFO[r.status as ReturnStatusKey];
  const img = r.orderItem.product.images[0]?.imageUrl;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div><Link href="/account/returns" className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Returns &amp; refunds</Link><h1 className="mt-1 text-[24px] font-extrabold text-dash-ink">Return {r.rma}</h1><p className="text-[13px] text-dash-muted">Requested <LocalDate value={r.createdAt} style="datetime" /> · Order <Link href={`/account/orders/${r.orderItem.order.orderNumber}`} className="font-semibold">{r.orderItem.order.orderNumber}</Link></p></div>

      <section className="rounded-3xl bg-dash-surface p-5 shadow-sm ring-1 ring-black/5 md:p-6" aria-label="Return status">
        <span className={`inline-block rounded-full px-3 py-1 text-[12px] font-extrabold ${info.tone}`}>{info.label}</span>
        <p className="mt-2 text-[14px] text-dash-ink">{info.customer}</p>
        <div className="mt-5"><ReturnSteps status={r.status} returnRequired={r.returnRequired} /></div>
        {r.status === "refunded" && r.refundReference ? <p className="mt-4 rounded-xl bg-srizoni-green/10 p-3 text-[13px] font-semibold text-dash-success">{formatPrice(Number(r.refundAmount))} refunded · reference {r.refundReference}</p> : null}
        {r.sellerNote && ["rejected", "approved", "received"].includes(r.status) ? <p className="mt-4 rounded-xl bg-dash-subtle p-3 text-[13px]"><b>Message from {r.seller.shopName}:</b> {r.sellerNote}</p> : null}
        {r.adminNote ? <p className="mt-3 rounded-xl bg-dash-subtle p-3 text-[13px]"><b>Srizoni:</b> {r.adminNote}</p> : null}
        {r.returnTracking ? <p className="mt-3 text-[13px] text-dash-muted">You sent it with <b className="text-dash-ink">{r.returnCourier}</b> · <span className="font-mono">{r.returnTracking}</span></p> : null}
        <div className="mt-4"><ReturnActions rma={r.rma} status={r.status} returnRequired={r.returnRequired} /></div>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 font-extrabold text-dash-ink">Item</h2>
        <div className="flex gap-3">
          <Link href={`/product/${r.orderItem.product.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{img ? <ProductImage src={img} alt="" sizes="64px" className="object-cover" /> : null}</Link>
          <div className="min-w-0 text-[13px]"><p className="line-clamp-2 text-[14px] font-semibold">{r.orderItem.product.title}</p><p className="text-dash-muted">Returning {r.quantity} of {r.orderItem.quantity} · sold by {r.seller.shopName}</p><p className="text-dash-muted">{reasonLabel(r.reason)} · wants a {r.resolution}</p><p className="mt-1 font-bold text-dash-warning">{r.resolution === "refund" ? `Refund ${formatPrice(Number(r.refundAmount))}` : "Replacement"}</p></div>
        </div>
        <p className="mt-3 rounded-xl bg-dash-subtle p-3 text-[13px] text-dash-ink">{r.details}</p>
      </section>

      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><h2 className="mb-3 font-extrabold text-dash-ink">History</h2><ReturnTimeline events={r.events} /></section>
    </div>
  );
}
