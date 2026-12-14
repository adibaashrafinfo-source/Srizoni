import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import ProductActiveToggle from "@/components/admin/ProductActiveToggle";
import { Pager, SortHeader, readTableParams } from "@/components/vendor/table";
import { prisma } from "@/lib/prisma";
import { isDemoMode, demoProducts } from "@/lib/demo";
import { formatTaka, toMinor } from "@/lib/money";

/**
 * Admin product list: every vendor's products, newest first, with sortable
 * columns and pagination (layout-spec.md section 7, same table as the vendor
 * catalogue). Each row opens the edit page; the Live/Hidden switch changes
 * only the listing flag.
 *
 * Guarded by src/middleware.ts (role ADMIN); the PATCH route re-checks it.
 */
export const dynamic = "force-dynamic";

const BASE_PATH = "/admin/products";
const PAGE_SIZE = 20;
const SORTABLE = ["title", "price", "stock", "createdAt"] as const;

type Row = {
  id: string;
  title: string;
  price: number;
  stock: number;
  isActive: boolean;
  createdAt: Date;
  categoryName: string | null;
  storeName: string;
  storeApproved: boolean;
  thumb: string | null;
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { sort, dir, page } = readTableParams(searchParams, SORTABLE, { sort: "createdAt", dir: "desc" });

  let total: number;
  let rows: Row[];

  if (isDemoMode) {
    const sorted = [...demoProducts].sort((a, b) => {
      const key = sort === "createdAt" ? "createdAt" : sort;
      const av = a[key as keyof typeof a] as string | number | Date;
      const bv = b[key as keyof typeof b] as string | number | Date;
      const cmp = av instanceof Date && bv instanceof Date ? av.getTime() - bv.getTime() : av > bv ? 1 : av < bv ? -1 : 0;
      return dir === "asc" ? cmp : -cmp;
    });
    total = sorted.length;
    rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      stock: p.stock,
      isActive: p.isActive,
      createdAt: p.createdAt,
      categoryName: p.category.name,
      storeName: p.vendor.storeName,
      storeApproved: true,
      thumb: p.images[0]?.url ?? null,
    }));
  } else {
    const [count, products] = await Promise.all([
      prisma.product.count(),
      prisma.product.findMany({
        include: {
          category: { select: { name: true } },
          vendor: { select: { storeName: true, status: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        },
        orderBy: { [sort]: dir },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    total = count;
    rows = products.map((p) => ({
      id: p.id,
      title: p.title,
      price: Number(p.price),
      stock: p.stock,
      isActive: p.isActive,
      createdAt: p.createdAt,
      categoryName: p.category?.name ?? null,
      storeName: p.vendor.storeName,
      storeApproved: p.vendor.status === "APPROVED",
      thumb: p.images[0]?.url ?? null,
    }));
  }

  const header = { basePath: BASE_PATH, sort, dir };

  return (
    <AdminShell
      active="products"
      title="Products"
      actions={
        <Link className="btn btn--primary" href="/admin/products/new">
          Add product
        </Link>
      }
    >
      {isDemoMode && (
        <div className="portal-notice" role="status">
          <p className="portal-notice__body">
            Preview mode: sample products are shown. Connect a database to edit or hide them.
          </p>
        </div>
      )}
      <section className="portal-panel">
        {total === 0 ? (
          <p className="portal-panel__empty">No products yet. Use <strong>Add product</strong> to list the first one.</p>
        ) : (
          <>
            <div className="data-table__scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader label="Product" column="title" {...header} />
                    <th scope="col" className="data-table__th">Store</th>
                    <th scope="col" className="data-table__th">Category</th>
                    <SortHeader label="Price" column="price" numeric {...header} />
                    <SortHeader label="Stock" column="stock" numeric {...header} />
                    <th scope="col" className="data-table__th">Listing</th>
                    <SortHeader label="Added" column="createdAt" numeric {...header} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="product-cell">
                          {row.thumb ? (
                            <img className="product-cell__thumb" src={row.thumb} alt="" loading="lazy" />
                          ) : (
                            <span className="product-cell__thumb is-empty" aria-hidden="true" />
                          )}
                          <Link className="data-table__link" href={`/admin/products/${row.id}`}>
                            {row.title}
                          </Link>
                        </div>
                      </td>
                      <td>
                        {row.storeName}
                        {row.storeApproved ? null : <p className="portal-form__hint is-error">Store not approved</p>}
                      </td>
                      <td>{row.categoryName ?? "Uncategorised"}</td>
                      <td className="is-numeric">{formatTaka(toMinor(row.price))}</td>
                      <td className="is-numeric">
                        {row.stock === 0 ? <span className="stock-out">Out of stock</span> : row.stock}
                      </td>
                      <td>
                        <ProductActiveToggle productId={row.id} isActive={row.isActive} disabled={isDemoMode} />
                        {row.isActive && !row.storeApproved ? (
                          <p className="portal-form__hint">Not shown to shoppers until the store is approved.</p>
                        ) : null}
                      </td>
                      <td className="is-numeric">{row.createdAt.toISOString().slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager basePath={BASE_PATH} sort={sort} dir={dir} page={page} pageSize={PAGE_SIZE} total={total} />
          </>
        )}
      </section>
    </AdminShell>
  );
}
