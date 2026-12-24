import { db } from "@/lib/db";
import { requireSeller } from "@/lib/guard";
import NewProductForm from "@/components/portal/NewProductForm";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireSeller();
  const cats = await db.category.findMany({ where: { isActive: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { parent: { select: { name: true } } } });
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Add product</h1>
      <NewProductForm categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))} />
    </div>
  );
}
