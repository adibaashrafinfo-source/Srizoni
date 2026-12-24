import Image from "next/image";
import Link from "next/link";
import { Eye, Pencil, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import ToggleButton from "@/components/portal/ToggleButton";
import ConfirmDelete from "@/components/portal/ConfirmDelete";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Products" };
const PER = 25;
const icon = "grid h-8 w-8 place-items-center rounded-lg text-dash-muted hover:bg-srizoni-bg hover:text-srizoni-navy";

export default async function AdminProducts({ searchParams }: { searchParams: { q?: string; page?: string; stock?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const page = Math.min(500, Math.max(1, Math.floor(Number(searchParams.page)) || 1));
  const out = searchParams.stock === "out";
  const where = { ...(q ? { title: { contains: q } } : {}), ...(out ? { stockQuantity: 0 } : {}) };
  const [products, total] = await Promise.all([
    db.product.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: { seller: { select: { shopName: true } }, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
    db.product.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const href = (p: number) => `/admin/products?${new URLSearchParams({ ...(q ? { q } : {}), ...(out ? { stock: "out" } : {}), page: String(p) })}`;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">{out ? "Out of stock" : "Products"} <span className="text-[13px] font-medium text-dash-muted">({total})</span></h1>
        <div className="flex flex-wrap gap-2">
          <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search title" aria-label="Search products" className="w-44 rounded-full border border-[#ddd] px-4 py-2 text-sm sm:w-56" /><button className="rounded-full bg-srizoni-navy px-4 py-2 text-sm font-bold text-white">Search</button></form>
          <Link href="/admin/products/new" className="inline-flex items-center gap-1.5 rounded-full bg-srizoni-orange px-5 py-2 text-sm font-bold text-white hover:bg-srizoni-orange-dark"><Plus aria-hidden="true" className="h-4 w-4" />Add product</Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full min-w-[820px] text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Product", "Shop", "Price", "Stock", "Visible", "Featured", "Actions"].map((h) => <th key={h} className={`px-4 py-3 font-semibold ${h === "Actions" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {products.length === 0 ? <EmptyRows cols={7}>{out ? "Nothing is out of stock." : q ? "No products match that search." : "No products yet."}</EmptyRows> : null}
            {products.map((p) => (
              <tr key={p.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-srizoni-bg">{p.images[0] ? <Image src={p.images[0].imageUrl} alt="" fill unoptimized sizes="44px" className="object-cover" /> : null}</span>
                    <span className="min-w-0"><span className="line-clamp-1 font-semibold">{p.title}</span><span className="text-[11px] text-dash-muted">ID {p.id}{p.sku ? ` · ${p.sku}` : ""}</span></span>
                  </div>
                </td>
                <td className="px-4 py-3">{p.seller.shopName}</td>
                <td className="px-4 py-3 font-semibold">{formatPrice(Number(p.price))}</td>
                <td className={`px-4 py-3 ${p.stockQuantity === 0 ? "font-bold text-srizoni-pink" : ""}`}>{p.stockQuantity === 0 ? "Out of stock" : p.stockQuantity}</td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/products/${p.id}`} field="isActive" value={p.isActive} onLabel="Visible — hide" offLabel="Hidden — show" /></td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/products/${p.id}`} field="isFeatured" value={p.isFeatured} onLabel="Featured" offLabel="Not featured" /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/product/${p.slug}`} target="_blank" aria-label={`View ${p.title}`} title="View in shop" className={icon}><Eye aria-hidden="true" className="h-4 w-4" /></Link>
                    <Link href={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.title}`} title="Edit" className={icon}><Pencil aria-hidden="true" className="h-4 w-4" /></Link>
                    <ConfirmDelete compact endpoint={`/api/admin/products/${p.id}`} name={p.title} title="Delete this product?" message={`"${p.title}" will be removed from the shop for good. A product that has orders can't be deleted; hide it instead.`} done="Product deleted" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 ? <div className="mt-4 flex items-center justify-center gap-3 text-[13px]">{page > 1 ? <Link href={href(page - 1)}>← Previous</Link> : null}<span>Page {page} of {pages}</span>{page < pages ? <Link href={href(page + 1)}>Next →</Link> : null}</div> : null}
    </div>
  );
}
