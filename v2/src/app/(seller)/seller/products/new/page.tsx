import { db } from "@/lib/db";
import { requireSeller } from "@/lib/guard";
import NewProductForm from "@/components/portal/NewProductForm";
import PageHeader from "@/components/dash/PageHeader";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireSeller();
  const cats = await db.category.findMany({ where: { isActive: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { parent: { select: { name: true } } } });
  return (
    <div>
      <PageHeader back={{ href: "/seller/products", label: "My products" }} title="Add product" description="Fill in the three required steps; the preview on the right shows the card shoppers will see." />
      <NewProductForm categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))} />
    </div>
  );
}
