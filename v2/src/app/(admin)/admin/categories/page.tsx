import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import CategoryForm from "@/components/portal/CategoryForm";
import CategoryIconSelect from "@/components/portal/CategoryIconSelect";
import ToggleButton from "@/components/portal/ToggleButton";

export const metadata = { title: "Categories" };

export default async function AdminCategories() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const all = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: { _count: { select: { products: true } } } });
  const tops = all.filter((c) => !c.parentId);
  const rows = tops.flatMap((t) => [{ c: t, depth: 0 }, ...all.filter((c) => c.parentId === t.id).map((c) => ({ c, depth: 1 }))]);
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Categories</h1>
      <CategoryForm parents={tops.map((t) => ({ id: t.id, name: t.name }))} />
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Name", "Icon", "URL", "Order", "Products", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {rows.length === 0 ? <EmptyRows cols={6}>No categories yet. Add one above.</EmptyRows> : null}
            {rows.map(({ c, depth }) => (
              <tr key={c.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className={`px-4 py-3 ${depth ? "pl-10 text-dash-muted" : "font-bold"}`}>{depth ? "↳ " : ""}{c.name}</td>
                <td className="px-4 py-3">{depth ? <span className="text-srizoni-faint">—</span> : <CategoryIconSelect id={c.id} value={c.icon} name={c.name} />}</td><td className="px-4 py-3 text-dash-muted">{c.slug}</td><td className="px-4 py-3">{c.sortOrder}</td><td className="px-4 py-3">{c._count.products}</td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/categories/${c.id}`} field="isActive" value={c.isActive} onLabel="Visible — hide" offLabel="Hidden — show" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
