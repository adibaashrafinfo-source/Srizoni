import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import NewProductForm from "@/components/portal/NewProductForm";
import ConfirmDelete from "@/components/portal/ConfirmDelete";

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
    <div className="max-w-3xl">
      <Link href="/admin/products" className="text-[13px] font-semibold text-srizoni-navy">← Products</Link>
      <div className="mb-4 mt-1 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">Edit product</h1><p className="text-[13px] text-dash-muted">{p.seller.shopName} · ID {p.id}</p></div>
        <div className="flex gap-2">
          <Link href={`/product/${p.slug}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full border border-srizoni-navy px-4 py-2 text-[13px] font-bold text-srizoni-navy hover:bg-srizoni-navy/5"><Eye aria-hidden="true" className="h-4 w-4" />View in shop</Link>
          <ConfirmDelete endpoint={`/api/admin/products/${p.id}`} name={p.title} title="Delete this product?" message={`"${p.title}" will be removed from the shop for good. A product that has orders can't be deleted; hide it instead.`} done="Product deleted" afterHref="/admin/products" />
        </div>
      </div>
      <NewProductForm
        categories={cats.filter((c) => c.parentId !== null).map((c) => ({ id: c.id, label: `${c.parent?.name} › ${c.name}` }))}
        initial={{
          title: p.title, categoryId: p.categoryId, description: p.description ?? "", price: Number(p.price), originalPrice: Number(p.originalPrice), stockQuantity: p.stockQuantity, badge: p.badge ?? "",
          images: (p.images ?? []).map((i) => i.imageUrl),
          variants: (p.variants ?? []).map((v) => ({ id: v.id, type: v.variantType, value: v.variantValue, priceAdjustment: Number(v.priceAdjustment), stockQuantity: v.stockQuantity })),
          specs: (p.specs ?? []).map((s) => ({ key: s.specKey, value: s.specValue })),
        }}
        endpoint={`/api/admin/products/${p.id}`} method="PUT" doneHref="/admin/products" submitLabel="Save changes" savedMessage="Product saved"
      />
    </div>
  );
}
