import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import CategoryForm from "@/components/portal/CategoryForm";
import CategoryIconSelect from "@/components/portal/CategoryIconSelect";
import ToggleButton from "@/components/portal/ToggleButton";
import { FolderTree } from "lucide-react";
import PageHeader from "@/components/dash/PageHeader";
import { DataTable, EmptyState, ListCard } from "@/components/dash/Table";

export const metadata = { title: "Categories" };

export default async function AdminCategories() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const all = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: { _count: { select: { products: true } } } });
  const tops = all.filter((c) => !c.parentId);
  const rows = tops.flatMap((t) => [{ c: t, depth: 0 }, ...all.filter((c) => c.parentId === t.id).map((c) => ({ c, depth: 1 }))]);
  return (
    <div>
      <PageHeader title="Categories" description="Top categories show in the shop menu with their icon; sub-categories sit under them." />
      <CategoryForm parents={tops.map((t) => ({ id: t.id, name: t.name }))} />
      <ListCard toolbar={<h2 className="text-[16px] font-bold">{tops.length} categories, {all.length - tops.length} sub-categories</h2>}>
        <DataTable
          minWidth={820}
          caption="Categories"
          cols={[{ label: "Name", main: true }, { label: "Icon" }, { label: "URL" }, { label: "Order", align: "right" }, { label: "Products", align: "right" }, { label: "Status" }]}
          empty={<EmptyState icon={FolderTree} title="No categories yet" text="Add one above." />}
          rows={rows.map(({ c, depth }) => ({
            key: c.id,
            className: depth ? "" : "bg-dash-subtle/40",
            cells: [
              depth ? <span key="n" className="pl-6 text-dash-ink/90"><span aria-hidden="true" className="mr-1 text-dash-muted">↳</span>{c.name}</span> : <b key="n">{c.name}</b>,
              depth ? <span key="i" className="text-dash-muted">—</span> : <CategoryIconSelect key="i" id={c.id} value={c.icon} name={c.name} />,
              <code key="u" className="text-[12px] text-dash-muted">/{c.slug}</code>,
              c.sortOrder,
              c._count.products,
              <ToggleButton key="t" endpoint={`/api/admin/categories/${c.id}`} field="isActive" value={c.isActive} onLabel="Visible — hide" offLabel="Hidden — show" />,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
