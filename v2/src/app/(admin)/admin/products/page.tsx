import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import Link from "next/link";
import { db } from "@/lib/db";
import ToggleButton from "@/components/portal/ToggleButton";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const q = searchParams.q?.trim().slice(0, 100);
  const products = await db.product.findMany({ where: q ? { title: { contains: q } } : undefined, orderBy: { id: "desc" }, take: 100, include: { seller: { select: { shopName: true } } } });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-extrabold text-srizoni-navy">Products</h1>
        <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search title" aria-label="Search products" className="rounded-full border border-[#ddd] px-4 py-2 text-sm" /><button className="rounded-full bg-srizoni-navy px-4 py-2 text-sm font-bold text-white">Search</button></form>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-srizoni-bg/80 text-[11px] uppercase tracking-wide text-srizoni-muted"><tr>{["Product", "Shop", "Price", "Stock", "Visible", "Featured"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {products.length === 0 ? <EmptyRows cols={6}>No products yet.</EmptyRows> : null}
            {products.map((p) => (
              <tr key={p.id} className="border-t border-[#eee] hover:bg-srizoni-bg/50">
                <td className="px-4 py-3"><Link href={`/product/${p.slug}`} className="font-semibold">{p.title}</Link></td>
                <td className="px-4 py-3">{p.seller.shopName}</td>
                <td className="px-4 py-3">{formatPrice(Number(p.price))}</td>
                <td className="px-4 py-3">{p.stockQuantity}</td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/products/${p.id}`} field="isActive" value={p.isActive} onLabel="Visible — hide" offLabel="Hidden — show" /></td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/products/${p.id}`} field="isFeatured" value={p.isFeatured} onLabel="Featured" offLabel="Not featured" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
