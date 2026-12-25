import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { Eye, PackageSearch, Pencil, Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import ToggleButton from "@/components/portal/ToggleButton";
import ConfirmDelete from "@/components/portal/ConfirmDelete";
import PageHeader from "@/components/dash/PageHeader";
import { DataTable, EmptyState, FilterTabs, ListCard, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { btn } from "@/components/dash/ui";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Products" };
const PER = 25;
const icon = "grid h-9 w-9 place-items-center rounded-lg text-dash-muted hover:bg-dash-subtle hover:text-dash-accent max-md:h-11 max-md:w-11";
const VIEWS = { all: "All", visible: "Visible", hidden: "Hidden", out: "Out of stock", low: "Low stock", featured: "Featured" } as const;
type View = keyof typeof VIEWS;
const WHERE: Record<View, Prisma.ProductWhereInput> = { all: {}, visible: { isActive: true }, hidden: { isActive: false }, out: { stockQuantity: 0 }, low: { stockQuantity: { gt: 0, lte: 5 } }, featured: { isFeatured: true } };

export default async function AdminProducts({ searchParams }: { searchParams: { q?: string; page?: string; stock?: string; view?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const page = pageOf(searchParams.page);
  // ?stock=out is the older link from the overview's "out of stock" task.
  const view: View = searchParams.stock === "out" ? "out" : searchParams.view && searchParams.view in VIEWS ? (searchParams.view as View) : "all";
  const search: Prisma.ProductWhereInput = q ? { OR: [{ title: { contains: q } }, { sku: { contains: q } }] } : {};
  const where = { ...search, ...WHERE[view] };
  const [products, total, counts] = await Promise.all([
    db.product.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: { seller: { select: { shopName: true } }, category: { select: { name: true } }, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }),
    db.product.count({ where }),
    Promise.all((Object.keys(VIEWS) as View[]).map((v) => db.product.count({ where: { ...search, ...WHERE[v] } }))),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (o: { view?: View; page?: number }) => urlWith("/admin/products", { view: (o.view ?? view) === "all" ? undefined : o.view ?? view, q, page: o.page });
  return (
    <div>
      <PageHeader title="Products" description="Every product in the marketplace. Hide one to take it off the shop without losing its order history." actions={<Link href="/admin/products/new" className={btn("primary")}><Plus size={17} aria-hidden="true" />Add product</Link>} />
      <ListCard
        toolbar={<>
          <FilterTabs label="Filter products" items={(Object.keys(VIEWS) as View[]).map((v, i) => ({ key: v, label: VIEWS[v], href: link({ view: v }), count: counts[i], active: v === view, alert: v === "out" }))} />
          <SearchBox action="/admin/products" value={q} label="Search products" placeholder="Search by name or SKU" keep={{ view: view === "all" ? undefined : view }} />
        </>}
        footer={<Pager page={page} pages={pages} total={total} unit="products" href={(p) => link({ page: p })} />}
      >
        <DataTable
          minWidth={960}
          caption="Products"
          cols={[{ label: "Product", main: true }, { label: "Shop" }, { label: "Price", align: "right" }, { label: "Stock", align: "right" }, { label: "Sold", align: "right" }, { label: "Visible" }, { label: "Featured" }, { label: "Actions", align: "right" }]}
          empty={<EmptyState icon={PackageSearch} title={q ? "No products match that search" : "No products here"} text={q ? "Try another word, or clear the search." : view === "all" ? "Add the first product, or approve a seller so they can add theirs." : "Nothing in this view right now."} action={view === "all" && !q ? <Link href="/admin/products/new" className={btn("primary", "sm")}>Add product</Link> : <Link href="/admin/products" className={btn("secondary", "sm")}>Show all products</Link>} />}
          rows={products.map((p) => ({
            key: p.id,
            cells: [
              <div key="p" className="flex items-center gap-3">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{p.images[0] ? <ProductImage src={p.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
                <span className="min-w-0"><span className="line-clamp-1 font-semibold text-dash-ink">{p.title}</span><span className="text-[12px] text-dash-muted">{p.category?.name ?? "No category"} · ID {p.id}{p.sku ? ` · ${p.sku}` : ""}</span></span>
              </div>,
              p.seller.shopName,
              <b key="pr">{formatPrice(Number(p.price))}</b>,
              p.stockQuantity === 0 ? <span key="s" className="font-bold text-dash-danger">Out of stock</span> : p.stockQuantity <= 5 ? <span key="s" className="font-bold text-dash-warning">{p.stockQuantity} left</span> : p.stockQuantity.toLocaleString("en-IN"),
              p.soldCount.toLocaleString("en-IN"),
              <ToggleButton key="v" endpoint={`/api/admin/products/${p.id}`} field="isActive" value={p.isActive} onLabel="Visible — hide" offLabel="Hidden — show" />,
              <ToggleButton key="f" endpoint={`/api/admin/products/${p.id}`} field="isFeatured" value={p.isFeatured} onLabel="Featured" offLabel="Not featured" />,
              <div key="a" className="flex justify-end gap-0.5">
                <Link href={`/product/${p.slug}`} target="_blank" aria-label={`View ${p.title}`} title="View in shop" className={icon}><Eye aria-hidden="true" className="h-4 w-4" /></Link>
                <Link href={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.title}`} title="Edit" className={icon}><Pencil aria-hidden="true" className="h-4 w-4" /></Link>
                <ConfirmDelete compact endpoint={`/api/admin/products/${p.id}`} name={p.title} title="Delete this product?" message={`"${p.title}" will be removed from the shop for good. A product that has orders can't be deleted; hide it instead.`} done="Product deleted" />
              </div>,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
