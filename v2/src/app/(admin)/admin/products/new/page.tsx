import Link from "next/link";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import NewProductForm from "@/components/portal/NewProductForm";

export const metadata = { title: "Add product" };

export default async function AdminNewProduct() {
  await requireAdmin();
  const [cats, sellers] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { parent: { select: { name: true } } } }),
    db.seller.findMany({ orderBy: { shopName: "asc" }, select: { id: true, shopName: true, status: true } }),
  ]);
  return (
    <div className="max-w-3xl">
      <Link href="/admin/products" className="text-[13px] font-semibold text-srizoni-navy">← Products</Link>
      <h1 className="mb-4 mt-1 text-[22px] font-extrabold text-srizoni-navy">Add product</h1>
      {sellers.length === 0 ? <p className="rounded-2xl bg-white p-6 text-sm text-srizoni-muted">Add a shop first: every product belongs to a shop.</p> : (
        <NewProductForm
          categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))}
          sellers={sellers.map((s) => ({ id: s.id, label: s.status === "approved" ? s.shopName : `${s.shopName} (${s.status})` }))}
          endpoint="/api/admin/products" doneHref="/admin/products"
        />
      )}
    </div>
  );
}
