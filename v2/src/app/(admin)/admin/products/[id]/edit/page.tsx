import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import NewProductForm from "@/components/portal/NewProductForm";
import ConfirmDelete from "@/components/portal/ConfirmDelete";
import PageHeader from "@/components/dash/PageHeader";
import { btn } from "@/components/dash/ui";

export const metadata = { title: "Edit product" };

export default async function AdminEditProduct({ params }: { params: { id: string } }) {
  await requireAdmin();
  const id = /^\d{1,9}$/.test(params.id) ? Number(params.id) : -1;
  const [p, cats] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { seller: { select: { shopName: true } }, images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { id: "asc" } }, specs: { orderBy: { sortOrder: "asc" } } } }),
    db.category.findMany({ where: { isActive: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], include: { parent: { select: { name: true } } } }),
  ]);
  if (!p) notFound();
  return (
    <div>
      <PageHeader back={{ href: "/admin/products", label: "Products" }} title="Edit product" description={`${p.seller.shopName} · ID ${p.id}`} actions={<>
        <Link href={`/product/${p.slug}`} target="_blank" className={btn("secondary")}><Eye aria-hidden="true" className="h-4 w-4" />View in shop</Link>
        <ConfirmDelete endpoint={`/api/admin/products/${p.id}`} name={p.title} title="Delete this product?" message={`"${p.title}" will be removed from the shop for good. A product that has orders can't be deleted; hide it instead.`} done="Product deleted" afterHref="/admin/products" />
      </>} />
      <NewProductForm
        categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))}
        initial={{
          title: p.title, categoryId: p.categoryId, description: p.description ?? "", price: Number(p.price), originalPrice: Number(p.originalPrice), stockQuantity: p.stockQuantity, badge: p.badge ?? "", dhakaOnly: p.dhakaOnly,
          images: (p.images ?? []).map((i) => i.imageUrl),
          variants: (p.variants ?? []).map((v) => ({ id: v.id, type: v.variantType, value: v.variantValue, priceAdjustment: Number(v.priceAdjustment), stockQuantity: v.stockQuantity })),
          specs: (p.specs ?? []).map((s) => ({ key: s.specKey, value: s.specValue })),
        }}
        endpoint={`/api/admin/products/${p.id}`} method="PUT" doneHref="/admin/products" submitLabel="Save changes" savedMessage="Product saved"
      />
    </div>
  );
}
