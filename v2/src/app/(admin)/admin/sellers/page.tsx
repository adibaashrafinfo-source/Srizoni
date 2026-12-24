import Link from "next/link";
import { Store } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import SellerActions from "@/components/portal/SellerActions";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, FilterTabs, ListCard, SearchBox, urlWith } from "@/components/dash/Table";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Sellers" };
const STATUSES = ["pending", "approved", "suspended"] as const;
const TONE = { pending: "warning", approved: "success", suspended: "danger" } as const;
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export default async function AdminSellers({ searchParams }: { searchParams: { status?: string; q?: string } }) {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const status = (STATUSES as readonly string[]).includes(searchParams.status ?? "") ? (searchParams.status as (typeof STATUSES)[number]) : undefined;
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const search = q ? { OR: [{ shopName: { contains: q } }, { user: { name: { contains: q } } }, { user: { email: { contains: q } } }] } : {};
  const [sellers, counts] = await Promise.all([
    db.seller.findMany({ where: { ...search, ...(status ? { status } : {}) }, orderBy: [{ status: "asc" }, { id: "desc" }], take: 200, include: { user: { select: { name: true, email: true, phone: true } }, _count: { select: { products: true } } } }),
    Promise.all([db.seller.count({ where: search }), ...STATUSES.map((s) => db.seller.count({ where: { ...search, status: s } }))]),
  ]);
  const link = (s?: string) => urlWith("/admin/sellers", { status: s, q });
  return (
    <div>
      <PageHeader title="Sellers" description="Approve new shops, suspend one that breaks the rules, and set each shop's commission. A rate change applies to new orders only." />
      <ListCard toolbar={<>
        <FilterTabs label="Filter sellers" items={[{ key: "all", label: "All", href: link(), count: counts[0], active: !status }, ...STATUSES.map((s, i) => ({ key: s, label: s[0].toUpperCase() + s.slice(1), href: link(s), count: counts[i + 1], active: status === s, alert: s === "pending" }))]} />
        <SearchBox action="/admin/sellers" value={q} label="Search sellers" placeholder="Shop, owner or email" keep={{ status }} />
      </>}>
        <DataTable
          minWidth={980}
          caption="Sellers"
          cols={[{ label: "Shop", main: true }, { label: "Owner" }, { label: "Products", align: "right" }, { label: "Sales", align: "right" }, { label: "Status" }, { label: "Actions", className: "md:w-[300px]" }]}
          empty={<EmptyState icon={Store} title={q ? "No shop matches that search" : status === "pending" ? "No applications waiting" : "No sellers here"} text={status === "pending" ? "New applications from the Sell on Srizoni page show up here." : undefined} />}
          rows={sellers.map((s) => ({
            key: s.id,
            cells: [
              <div key="s" className="flex items-center gap-3">
                <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-dash-accent-soft text-[13px] font-extrabold text-dash-accent">{s.shopName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                <span className="min-w-0"><Link href={`/search?seller=${s.shopSlug}`} target="_blank" className="block truncate py-1 font-semibold text-dash-ink hover:text-dash-accent max-md:py-3">{s.shopName}</Link><span className="block truncate text-[12px] text-dash-muted">{[s.businessCategory, s.businessAddress].filter(Boolean).join(" · ") || "—"} · since {day(s.createdAt)}</span></span>
              </div>,
              <span key="o" className="block min-w-0"><span className="block font-medium">{s.user.name}</span><span className="block truncate text-[12px] text-dash-muted">{s.user.email}{s.user.phone ? ` · ${s.user.phone}` : ""}</span></span>,
              s._count.products,
              <b key="t">{formatPrice(Number(s.totalSales))}</b>,
              <span key="st" className="inline-flex flex-col items-end gap-0.5 md:items-start"><Badge tone={TONE[s.status as keyof typeof TONE] ?? "muted"}>{s.status[0].toUpperCase() + s.status.slice(1)}</Badge><span className="text-[11px] text-dash-muted">{Number(s.commissionRate)}% commission</span></span>,
              <SellerActions key="a" id={s.id} status={s.status} commission={Number(s.commissionRate)} />,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
