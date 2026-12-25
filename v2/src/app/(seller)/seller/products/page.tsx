import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { Eye, PackageSearch, Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import ProductToggle from "@/components/portal/ProductToggle";
import QuickEdit from "@/components/portal/QuickEdit";
import PageHeader from "@/components/dash/PageHeader";
import { DataTable, EmptyState, FilterTabs, ListCard, SearchBox, urlWith } from "@/components/dash/Table";
import { btn } from "@/components/dash/ui";

export const metadata = { title: "My products" };
const VIEWS = { all: "All", live: "Live", hidden: "Hidden", low: "Low stock", out: "Out of stock" } as const;
type View = keyof typeof VIEWS;
const WHERE: Record<View, Prisma.ProductWhereInput> = { all: {}, live: { isActive: true }, hidden: { isActive: false }, low: { stockQuantity: { gt: 0, lte: 5 } }, out: { stockQuantity: 0 } };

export default async function SellerProducts({ searchParams }: { searchParams: { view?: string; q?: string } }) {
  const { seller } = await requireSeller();
  const view: View = searchParams.view && searchParams.view in VIEWS ? (searchParams.view as View) : "all";
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  // Always scoped to this shop.
  const base: Prisma.ProductWhereInput = { sellerId: seller.id, ...(q ? { OR: [{ title: { contains: q } }, { sku: { contains: q } }] } : {}) };
  const [products, counts] = await Promise.all([
    db.product.findMany({ where: { ...base, ...WHERE[view] }, orderBy: { id: "desc" }, take: 200, include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } }),
    Promise.all((Object.keys(VIEWS) as View[]).map((v) => db.product.count({ where: { ...base, ...WHERE[v] } }))),
  ]);
  const link = (v: View) => urlWith("/seller/products", { view: v === "all" ? undefined : v, q });
  return (
    <div>
      <PageHeader title="My products" description="Change a price or stock right here; hide a product to take it off the shop for now." actions={<Link href="/seller/products/new" className={btn("primary")}><Plus size={17} aria-hidden="true" />Add product</Link>} />
      <ListCard toolbar={<>
        <FilterTabs label="Filter products" items={(Object.keys(VIEWS) as View[]).map((v, i) => ({ key: v, label: VIEWS[v], href: link(v), count: counts[i], active: v === view, alert: v === "out" || v === "low" }))} />
        <SearchBox action="/seller/products" value={q} label="Search your products" placeholder="Name or SKU" keep={{ view: view === "all" ? undefined : view }} />
      </>}>
        <DataTable
          minWidth={860}
          caption="Your products"
          cols={[{ label: "Product", main: true }, { label: "Price and stock" }, { label: "Sold", align: "right" }, { label: "Status" }, { label: "View", align: "right" }]}
          empty={<EmptyState icon={PackageSearch} title={q ? "No product matches that search" : view === "all" ? "No products yet" : "Nothing in this view"} text={view === "all" && !q ? "Add your first product: a clear photo and an honest title sell best." : undefined} action={view === "all" && !q ? <Link href="/seller/products/new" className={btn("primary", "sm")}>Add product</Link> : undefined} />}
          rows={products.map((p) => ({
            key: p.id,
            cells: [
              <div key="p" className="flex items-center gap-3">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{p.images[0] ? <ProductImage src={p.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
                <span className="min-w-0"><span className="line-clamp-1 font-semibold">{p.title}</span><span className="text-[12px] text-dash-muted">{p.sku ?? `ID ${p.id}`}{p.stockQuantity === 0 ? <b className="ml-2 text-dash-danger">Out of stock</b> : p.stockQuantity <= 5 ? <b className="ml-2 text-dash-warning">Only {p.stockQuantity} left</b> : null}</span></span>
              </div>,
              <QuickEdit key="q" id={p.id} title={p.title} price={Number(p.price)} stock={p.stockQuantity} original={Number(p.originalPrice)} />,
              p.soldCount.toLocaleString("en-IN"),
              <ProductToggle key="t" id={p.id} active={p.isActive} />,
              <Link key="v" href={`/product/${p.slug}`} target="_blank" aria-label={`View ${p.title} in the shop`} title="View in shop" className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-dash-muted hover:bg-dash-subtle hover:text-dash-accent max-md:h-11 max-md:w-11"><Eye size={16} aria-hidden="true" /></Link>,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
