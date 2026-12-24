import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import PageHeader from "@/components/dash/PageHeader";
import SearchResults from "@/components/dash/SearchResults";
import StatusPill from "@/components/portal/StatusPill";

export const metadata = { title: "Search" };

export default async function AdminSearch({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdmin();
  const raw = searchParams.q?.trim().slice(0, 80) ?? "";
  const q = raw.length >= 2 ? raw : "";
  const [orders, products, users] = q ? await Promise.all([
    db.order.findMany({ where: { OR: [{ orderNumber: { contains: q } }, { paymentReference: { contains: q } }, { user: { name: { contains: q } } }, { user: { email: { contains: q } } }] }, orderBy: { id: "desc" }, take: 8, select: { orderNumber: true, status: true, totalAmount: true, user: { select: { name: true } } } }),
    db.product.findMany({ where: { OR: [{ title: { contains: q } }, { sku: { contains: q } }] }, orderBy: { id: "desc" }, take: 8, select: { id: true, title: true, price: true, seller: { select: { shopName: true } }, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
    db.user.findMany({ where: { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] }, orderBy: { id: "desc" }, take: 8, select: { id: true, name: true, email: true, role: true } }),
  ]) : [[], [], []];
  return (
    <div>
      <PageHeader title={q ? `Results for “${q}”` : "Search"} description="Orders by number, TrxID or customer; products by name or SKU; people by name, email or mobile." />
      <SearchResults q={q} groups={[
        { title: "Orders", more: `/admin/orders?q=${encodeURIComponent(q)}`, hits: orders.map((o) => ({ href: `/admin/orders?q=${encodeURIComponent(o.orderNumber)}`, title: o.orderNumber, sub: o.user.name, right: <span className="flex items-center gap-2"><StatusPill status={o.status} /><b className="text-[13px]">{formatPrice(Number(o.totalAmount))}</b></span> })) },
        { title: "Products", more: `/admin/products?q=${encodeURIComponent(q)}`, hits: products.map((p) => ({ href: `/admin/products/${p.id}/edit`, title: p.title, sub: p.seller.shopName, image: p.images[0]?.imageUrl ?? null, right: <b className="text-[13px]">{formatPrice(Number(p.price))}</b> })) },
        { title: "People", more: `/admin/users?q=${encodeURIComponent(q)}`, hits: users.map((u) => ({ href: `/admin/users/${u.id}`, title: u.name, sub: u.email, right: <span className="rounded-full bg-dash-subtle px-2.5 py-0.5 text-[11px] font-bold capitalize">{u.role}</span> })) },
      ]} />
    </div>
  );
}
