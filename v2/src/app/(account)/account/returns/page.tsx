import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { ClipboardCheck, Package, Send, Wallet } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import PageHeader from "@/components/dash/PageHeader";
import LocalDate from "@/components/layout/LocalDate";
import { STATUS_INFO, RETURN_WINDOW_DAYS, reasonLabel, type ReturnStatusKey } from "@/lib/returns";

export const metadata = { title: "Returns & refunds" };

const HOW = [
  { icon: ClipboardCheck, title: "1. Request", text: `Pick the item from a delivered order within ${RETURN_WINDOW_DAYS} days and tell us what is wrong.` },
  { icon: Send, title: "2. Seller decides", text: "Your request goes to the seller. If they decline, you can ask Srizoni to review." },
  { icon: Package, title: "3. Send it back", text: "Post the item with any courier and add the tracking number." },
  { icon: Wallet, title: "4. Get your refund", text: "Once it arrives, Srizoni sends your money back to bKash, Nagad or your bank." },
];

export default async function ReturnsPage() {
  const user = await requireUser();
  const list = await db.returnRequest.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100,
    include: { orderItem: { select: { product: { select: { title: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } }, order: { select: { orderNumber: true } } } } },
  });
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHeader title="Returns & refunds" description={`Return an item within ${RETURN_WINDOW_DAYS} days of delivery. Follow each request here until your money is back.`} />
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-8 text-center">
          <p className="font-bold text-dash-ink">No returns yet</p>
          <p className="mt-1 text-sm text-dash-muted">Open a delivered order and choose <b>Return item</b> next to the product.</p>
          <Link href="/account/orders?tab=delivered" className="mt-4 inline-block rounded-xl bg-dash-cta px-6 py-2.5 text-sm font-bold text-dash-on-fill hover:text-dash-on-fill">See delivered orders</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => {
            const info = STATUS_INFO[r.status as ReturnStatusKey];
            const img = r.orderItem.product.images[0]?.imageUrl;
            return (
              <li key={r.id}>
                <Link href={`/account/returns/${r.rma}`} className="flex gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 text-dash-ink transition hover:shadow-dash-sm">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{img ? <ProductImage src={img} alt="" sizes="64px" className="object-cover" /> : null}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2"><b className="text-[14px]">{r.rma}</b><span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${info.tone}`}>{info.label}</span></span>
                    <span className="mt-0.5 line-clamp-1 block text-[14px] font-semibold">{r.orderItem.product.title} × {r.quantity}</span>
                    <span className="block text-[12px] text-dash-muted">{reasonLabel(r.reason)} · Order {r.orderItem.order.orderNumber} · <LocalDate value={r.createdAt} /></span>
                  </span>
                  <span className="hidden text-right sm:block"><span className="block text-[11px] text-dash-muted">{r.resolution === "refund" ? "Refund" : "Replacement"}</span><b className="text-dash-warning">{formatPrice(Number(r.refundAmount))}</b></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <section aria-label="How returns work" className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 font-extrabold text-dash-ink">How returns work</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW.map(({ icon: Icon, title, text }) => (
            <li key={title}><span className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-srizoni-navy/10 text-dash-accent"><Icon size={20} aria-hidden="true" /></span><p className="text-[14px] font-bold text-dash-ink">{title}</p><p className="text-[12px] text-dash-muted">{text}</p></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
