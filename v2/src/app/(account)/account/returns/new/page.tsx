import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import LocalDate from "@/components/layout/LocalDate";
import ReturnForm from "@/components/returns/ReturnForm";
import { RETURN_WINDOW_DAYS, returnDeadline, returnableQty } from "@/lib/returns";

export const metadata = { title: "Return an item" };

export default async function NewReturnPage({ searchParams }: { searchParams: { item?: string } }) {
  const user = await requireUser();
  const id = Number(searchParams.item);
  const item = Number.isInteger(id) && id > 0 ? await db.orderItem.findFirst({
    where: { id, order: { userId: user.id } },
    include: { product: { select: { title: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } }, order: { select: { orderNumber: true, status: true, updatedAt: true, events: { select: { status: true, createdAt: true } } } }, returns: { select: { quantity: true, status: true } } },
  }) : null;
  if (!item) redirect("/account/orders?tab=delivered");
  const back = `/account/orders/${item.order.orderNumber}`;
  const deadline = returnDeadline(item.order);
  const left = returnableQty(item.quantity, item.returns);
  const reason = item.order.status !== "delivered" ? "This order has not been delivered yet." : deadline.getTime() < Date.now() ? `The ${RETURN_WINDOW_DAYS}-day return window for this item has ended.` : left === 0 ? "This item already has a return request." : null;
  const img = item.product.images[0]?.imageUrl;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div><Link href={back} className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Order {item.order.orderNumber}</Link><h1 className="mt-1 text-[24px] font-extrabold text-dash-ink">Return an item</h1></div>
      <div className="flex gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4">
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{img ? <ProductImage src={img} alt="" sizes="64px" className="object-cover" /> : null}</span>
        <div className="min-w-0"><p className="line-clamp-2 text-[14px] font-semibold">{item.product.title}</p><p className="text-[12px] text-dash-muted">Qty {item.quantity} · {formatPrice(Number(item.totalPrice))}</p>{!reason ? <p className="text-[12px] text-dash-muted">Return by <b><LocalDate value={deadline} /></b></p> : null}</div>
      </div>
      {reason ? (
        <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6 text-center"><p className="font-bold text-dash-ink">{reason}</p><Link href={back} className="mt-3 inline-block text-[13px] font-semibold">Back to the order</Link></div>
      ) : (
        <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><ReturnForm orderItemId={item.id} max={left} /></div>
      )}
    </div>
  );
}
