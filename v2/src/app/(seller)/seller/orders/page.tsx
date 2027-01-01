import ProductImage from "@/components/ui/ProductImage";
import { PackageOpen } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import StatusPill from "@/components/portal/StatusPill";
import PageHeader from "@/components/dash/PageHeader";
import Link from "next/link";
import { btn } from "@/components/dash/ui";
import { DataTable, EmptyState, FilterTabs, ListCard, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";
import { lineOptions } from "@/lib/variant-key";

export const metadata = { title: "Seller orders" };
const PER = 30;
const VIEWS = { all: "All", ship: "To ship", shipped: "Shipped", delivered: "Delivered", closed: "Cancelled & returned" } as const;
type View = keyof typeof VIEWS;
const STATUS: Record<View, Prisma.OrderItemWhereInput> = {
  all: {}, ship: { order: { status: { in: ["pending", "confirmed", "processing"] } } }, shipped: { order: { status: "shipped" } }, delivered: { order: { status: "delivered" } }, closed: { order: { status: { in: ["cancelled", "returned"] } } },
};
const when = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" });
type Address = { fullName?: string; phone?: string; district?: string; division?: string; address?: string };

export default async function SellerOrders({ searchParams }: { searchParams: { view?: string; q?: string; page?: string } }) {
  const { seller } = await requireSeller();
  const view: View = searchParams.view && searchParams.view in VIEWS ? (searchParams.view as View) : "all";
  const q = searchParams.q?.trim().slice(0, 60) || undefined;
  const page = pageOf(searchParams.page);
  // Only this shop's lines of each order: a seller never sees what else the shopper bought.
  const base: Prisma.OrderItemWhereInput = { sellerId: seller.id, ...(q ? { OR: [{ order: { orderNumber: { contains: q } } }, { product: { title: { contains: q } } }] } : {}) };
  const where = { ...base, ...STATUS[view] };
  const [items, total, counts] = await Promise.all([
    db.orderItem.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, include: { product: { select: { title: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { imageUrl: true } } } }, variant: { select: { variantType: true, variantValue: true } }, order: { select: { orderNumber: true, status: true, createdAt: true, paymentMethod: true, paymentStatus: true, shippingAddress: true } } } }),
    db.orderItem.count({ where }),
    Promise.all((Object.keys(VIEWS) as View[]).map((v) => db.orderItem.count({ where: { ...base, ...STATUS[v] } }))),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (o: { view?: View; page?: number }) => urlWith("/seller/orders", { view: (o.view ?? view) === "all" ? undefined : o.view ?? view, q, page: o.page });
  return (
    <div>
      <PageHeader title="Orders" description="Pack the “To ship” orders first, then send each parcel from Delivery: through a Srizoni hub or with your own courier." actions={<Link href="/seller/delivery" className={btn("primary")}>Send parcels</Link>} />
      <ListCard
        toolbar={<>
          <FilterTabs label="Filter orders" items={(Object.keys(VIEWS) as View[]).map((v, i) => ({ key: v, label: VIEWS[v], href: link({ view: v }), count: counts[i], active: v === view, alert: v === "ship" }))} />
          <SearchBox action="/seller/orders" value={q} label="Search your orders" placeholder="Order number or product" keep={{ view: view === "all" ? undefined : view }} />
        </>}
        footer={<Pager page={page} pages={pages} total={total} unit="order lines" href={(p) => link({ page: p })} />}
      >
        <DataTable
          minWidth={980}
          caption="Your orders"
          cols={[{ label: "Product", main: true }, { label: "Order" }, { label: "Qty", align: "right" }, { label: "Total", align: "right" }, { label: "Ship to" }, { label: "Status" }]}
          empty={<EmptyState icon={PackageOpen} title={q ? "No order matches that search" : view === "ship" ? "Nothing to ship right now" : "No orders here yet"} text={view === "ship" ? "New orders show up here as soon as a shopper buys from you." : undefined} />}
          rows={items.map((i) => {
            const a = (i.order.shippingAddress ?? {}) as Address;
            return {
              key: i.id,
              cells: [
                <div key="p" id={i.order.orderNumber} className="flex items-center gap-3">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-dash-subtle">{i.product.images?.[0] ? <ProductImage src={i.product.images[0].imageUrl} alt="" sizes="44px" className="object-cover" /> : null}</span>
                  <span className="min-w-0"><span className="line-clamp-1 font-semibold">{i.product.title}</span>{lineOptions(i) ? <span className="text-[12px] text-dash-muted">{lineOptions(i)}</span> : null}</span>
                </div>,
                <span key="o"><b className="font-mono">{i.order.orderNumber}</b><span className="block text-[12px] text-dash-muted">{when(i.order.createdAt)} · {i.order.paymentMethod.toUpperCase()}{i.order.paymentMethod !== "cod" ? ` ${i.order.paymentStatus}` : ""}</span></span>,
                i.quantity,
                <b key="t">{formatPrice(Number(i.totalPrice))}</b>,
                <span key="a" className="block min-w-0 text-[13px]"><span className="block font-medium">{a.fullName} · {a.phone}</span><span className="block text-[12px] text-dash-muted">{[a.address, a.district, a.division].filter(Boolean).join(", ")}</span></span>,
                <StatusPill key="s" status={i.order.status} />,
              ],
            };
          })}
        />
      </ListCard>
    </div>
  );
}
