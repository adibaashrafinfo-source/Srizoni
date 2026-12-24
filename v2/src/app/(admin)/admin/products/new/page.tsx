import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import NewProductForm from "@/components/portal/NewProductForm";
import PageHeader from "@/components/dash/PageHeader";

export const metadata = { title: "Add product" };

export default async function AdminNewProduct() {
  await requireAdmin();
  const [cats, sellers] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { parent: { select: { name: true } } } }),
    db.seller.findMany({ orderBy: { shopName: "asc" }, select: { id: true, shopName: true, status: true } }),
  ]);
  return (
    <div>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="Add product" description="List a product for one of the shops. The preview on the right shows the card shoppers will see." />
      {sellers.length === 0 ? <p className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6 text-sm text-dash-muted">Add a shop first: every product belongs to a shop.</p> : (
        <NewProductForm
          categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))}
          sellers={sellers.map((s) => ({ id: s.id, label: s.status === "approved" ? s.shopName : `${s.shopName} (${s.status})` }))}
          endpoint="/api/admin/products" doneHref="/admin/products"
        />
      )}
    </div>
  );
}
