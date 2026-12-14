import AdminShell from "@/components/admin/AdminShell";
import ProductForm from "@/components/vendor/ProductForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode, demoProducts } from "@/lib/demo";

/**
 * Admin product upload: list a product on behalf of an approved vendor, with
 * the same options a vendor sees (condition, badges, delivery, returns,
 * warranty, specifications). Guarded by src/middleware.ts (role ADMIN);
 * POST /api/admin/products re-checks it.
 */
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [vendors, categories] = isDemoMode
    ? [
        [...new Map(demoProducts.map((p) => [p.vendor.id, { id: p.vendor.id, name: p.vendor.storeName }])).values()],
        [...new Map(demoProducts.map((p) => [p.category.id, { id: p.category.id, name: p.category.name }])).values()],
      ]
    : await Promise.all([
        prisma.vendor.findMany({
          where: { status: "APPROVED" },
          select: { id: true, storeName: true },
          orderBy: { storeName: "asc" },
        }),
        prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
      ]).then(([v, c]) => [
        v.map((x) => ({ id: x.id, name: x.storeName })),
        c,
      ]);

  return (
    <AdminShell active="products" title="Add product">
      {isDemoMode && (
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">
            Preview mode: there is no database, so products cannot be saved. The form shows the options.
          </p>
        </div>
      )}
      <section className="portal-panel">
        <ProductForm
          categories={categories}
          vendors={vendors}
          endpoint="/api/admin/products"
          successHref="/admin/products"
          cancelHref="/admin/dashboard"
        />
      </section>
    </AdminShell>
  );
}
