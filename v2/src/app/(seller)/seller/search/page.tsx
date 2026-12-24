import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import PageHeader from "@/components/dash/PageHeader";
import SearchResults from "@/components/dash/SearchResults";
import StatusPill from "@/components/portal/StatusPill";

export const metadata = { title: "Search" };

export default async function SellerSearch({ searchParams }: { searchParams: { q?: string } }) {
  const { seller } = await requireSeller();
  const raw = searchParams.q?.trim().slice(0, 80) ?? "";
  const q = raw.length >= 2 ? raw : "";
  // Every query is limited to this shop.
  const [products, lines] = q ? await Promise.all([
    db.product.findMany({ where: { sellerId: seller.id, OR: [{ title: { contains: q } }, { sku: { contains: q } }] }, orderBy: { id: "desc" }, take: 10, select: { id: true, title: true, price: true, stockQuantity: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
    db.orderItem.findMany({ where: { sellerId: seller.id, OR: [{ order: { orderNumber: { contains: q } } }, { product: { title: { contains: q } } }] }, orderBy: { id: "desc" }, take: 10, select: { id: true, quantity: true, totalPrice: true, product: { select: { title: true } }, order: { select: { orderNumber: true, status: true } } } }),
  ]) : [[], []];
  return (
    <div>
      <PageHeader title={q ? `Results for “${q}”` : "Search"} description="Your orders by number or product, and your products by name or SKU." />
      <SearchResults q={q} groups={[
        { title: "Orders", more: "/seller/orders", hits: lines.map((l) => ({ href: `/seller/orders#${l.order.orderNumber}`, title: l.order.orderNumber, sub: `${l.product.title} × ${l.quantity}`, right: <span className="flex items-center gap-2"><StatusPill status={l.order.status} /><b className="text-[13px]">{formatPrice(Number(l.totalPrice))}</b></span> })) },
        { title: "Products", more: "/seller/products", hits: products.map((p) => ({ href: "/seller/products", title: p.title, sub: `${p.stockQuantity} in stock`, image: p.images[0]?.imageUrl ?? null, right: <b className="text-[13px]">{formatPrice(Number(p.price))}</b> })) },
      ]} />
    </div>
  );
}
