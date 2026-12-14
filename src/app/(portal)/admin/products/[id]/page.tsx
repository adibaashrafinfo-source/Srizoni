import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ProductForm, { type ProductFormInitial } from "@/components/vendor/ProductForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { parseBadges } from "@/lib/products";

/**
 * Admin edit: the same form the vendor uses, pre-filled with the product as it
 * is stored. Saves through PATCH /api/admin/products/[id]. The store (vendor)
 * stays the same; to move a product to another store, list it again.
 *
 * Guarded by src/middleware.ts (role ADMIN); the PATCH route re-checks it.
 */
export const dynamic = "force-dynamic";

export default async function AdminEditProductPage({ params }: { params: { id: string } }) {
  if (isDemoMode) {
    return (
      <AdminShell active="products" title="Edit product">
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">
            Preview mode: there is no database, so products cannot be edited here.{" "}
            <Link href="/admin/products">Back to products</Link>
          </p>
        </div>
      </AdminShell>
    );
  }

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id: params.id },
      include: {
        vendor: { select: { storeName: true, status: true } },
        images: { orderBy: { sortOrder: "asc" }, select: { url: true } },
        specs: { orderBy: { sortOrder: "asc" }, select: { label: true, value: true } },
        variants: { orderBy: { sortOrder: "asc" }, select: { value: true, sku: true, stock: true } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  const initial: ProductFormInitial = {
    title: product.title,
    description: product.description,
    price: Number(product.price),
    compareAtPrice: product.compareAtPrice === null ? null : Number(product.compareAtPrice),
    stock: product.stock,
    categoryId: product.categoryId,
    condition: product.condition,
    badges: parseBadges(product.badges),
    shippingFee: Number(product.shippingFee),
    deliveryMinDays: product.deliveryMinDays,
    deliveryMaxDays: product.deliveryMaxDays,
    returnDays: product.returnDays,
    warrantyText: product.warrantyText,
    images: product.images.map((i) => i.url),
    specs: product.specs.map((s) => ({ label: s.label, value: s.value })),
    variantOptionName: product.variantOptionName,
    variants: product.variants.map((v) => ({ value: v.value, sku: v.sku ?? "", stock: String(v.stock) })),
  };

  const storeApproved = product.vendor.status === "APPROVED";

  return (
    <AdminShell active="products" title="Edit product">
      <p className="portal-form__hint">
        Store: <strong>{product.vendor.storeName}</strong>
        {storeApproved ? null : " — this store is not approved, so the product is hidden from shoppers."}{" "}
        <Link href={`/product/${product.slug}`}>View on the storefront</Link>
      </p>
      <section className="portal-panel">
        <ProductForm
          categories={categories}
          endpoint={`/api/admin/products/${product.id}`}
          method="PATCH"
          successHref="/admin/products"
          cancelHref="/admin/products"
          initial={initial}
        />
      </section>
    </AdminShell>
  );
}
