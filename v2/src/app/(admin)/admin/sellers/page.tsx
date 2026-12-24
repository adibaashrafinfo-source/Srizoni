import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import SellerActions from "@/components/portal/SellerActions";

export const metadata = { title: "Sellers" };

export default async function AdminSellers() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const sellers = await db.seller.findMany({ orderBy: [{ status: "asc" }, { id: "desc" }], include: { user: { select: { name: true, email: true, phone: true } }, _count: { select: { products: true } } } });
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Sellers</h1>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Shop", "Owner", "Category", "Products", "Commission", "Status / actions"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {sellers.length === 0 ? <EmptyRows cols={6}>No seller applications yet.</EmptyRows> : null}
            {sellers.map((s) => (
              <tr key={s.id} className="border-t border-dash-line shadow-dash-xs align-top">
                <td className="px-4 py-3 font-semibold">{s.shopName}<div className="font-normal text-dash-muted">{s.businessAddress}</div></td>
                <td className="px-4 py-3">{s.user.name}<div className="text-dash-muted">{s.user.email}{s.user.phone ? ` · ${s.user.phone}` : ""}</div></td>
                <td className="px-4 py-3">{s.businessCategory}</td>
                <td className="px-4 py-3">{s._count.products}</td>
                <td className="px-4 py-3">{Number(s.commissionRate)}%</td>
                <td className="px-4 py-3"><SellerActions id={s.id} status={s.status} commission={Number(s.commissionRate)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
