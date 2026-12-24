import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import RatingStars from "@/components/ui/RatingStars";

export const metadata = { title: "Your reviews" };

export default async function MyReviews() {
  const user = await requireUser();
  const rows = await db.review.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { product: { select: { title: true, slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } } } });
  // Items from delivered orders the shopper has not reviewed yet.
  const pending = await db.orderItem.findMany({ where: { order: { userId: user.id, status: "delivered" } }, orderBy: { id: "desc" }, take: 30, select: { product: { select: { id: true, title: true, slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { imageUrl: true } } } } } });
  const reviewed = new Set(rows.map((r) => r.productId));
  const toReview = Array.from(new Map(pending.filter((i) => i.product.slug && !reviewed.has(i.product.id)).map((i) => [i.product.id, i.product])).values()).slice(0, 6);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-[24px] font-extrabold text-srizoni-ink">Your reviews</h1>
      {toReview.length ? (
        <section aria-label="Waiting for your review" className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
          <h2 className="mb-3 font-extrabold text-srizoni-ink">Waiting for your review</h2>
          <ul className="grid gap-3 sm:grid-cols-2">{toReview.map((p) => (
            <li key={p.id}><Link href={`/product/${p.slug}#write-review`} className="flex items-center gap-3 rounded-xl border border-dash-line shadow-dash-xs p-2.5 text-srizoni-ink hover:bg-srizoni-bg"><span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-srizoni-bg">{p.images?.[0] ? <Image src={p.images[0].imageUrl} alt="" fill sizes="48px" className="object-cover" unoptimized /> : null}</span><span className="min-w-0 flex-1"><span className="line-clamp-1 text-[13px] font-semibold">{p.title}</span><span className="text-[12px] font-bold text-srizoni-orange">Write a review</span></span></Link></li>
          ))}</ul>
        </section>
      ) : null}
      {rows.length === 0 ? <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-10 text-center text-sm text-dash-muted">You have not written any reviews yet. After an order is delivered you can review the items from its page.</div> : (
        <ul className="space-y-3">{rows.map((r) => (
          <li key={r.id} className="flex gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4">
            <Link href={`/product/${r.product.slug}`} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-srizoni-bg">{r.product.images[0] ? <Image src={r.product.images[0].imageUrl} alt="" fill sizes="64px" className="object-cover" unoptimized /> : null}</Link>
            <div className="min-w-0"><Link href={`/product/${r.product.slug}`} className="line-clamp-1 text-[14px] font-semibold text-srizoni-ink">{r.product.title}</Link><div className="mt-0.5 flex items-center gap-2"><RatingStars rating={r.rating} /><span className="text-[12px] text-dash-muted">{r.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</span></div>{r.comment ? <p className="mt-1 text-[13px]">{r.comment}</p> : null}</div>
          </li>))}
        </ul>
      )}
    </div>
  );
}
