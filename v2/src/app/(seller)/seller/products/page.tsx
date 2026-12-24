import Link from "next/link";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import ProductToggle from "@/components/portal/ProductToggle";

export const metadata = { title: "My products" };

export default async function SellerProducts() {
  const { seller } = await requireSeller();
  const products = await db.product.findMany({ where: { sellerId: seller.id }, orderBy: { id: "desc" }, include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } });
  return (
    <div>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">My products</h1><Link href="/seller/products/new" className="rounded-full bg-srizoni-orange px-5 py-2 text-[13px] font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">Add product</Link></div>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Product", "Price", "Stock", "Sold", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className="px-4 py-3"><Link href={`/product/${p.slug}`} className="font-semibold">{p.title}</Link></td>
                <td className="px-4 py-3">{formatPrice(Number(p.price))}</td>
                <td className="px-4 py-3">{p.stockQuantity}</td>
                <td className="px-4 py-3">{p.soldCount}</td>
                <td className="px-4 py-3"><ProductToggle id={p.id} active={p.isActive} /></td>
              </tr>
            ))}
            {products.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-dash-muted">No products yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
