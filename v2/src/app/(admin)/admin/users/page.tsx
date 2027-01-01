import Link from "next/link";
import { Eye, Pencil, UserSearch } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import ConfirmDelete from "@/components/portal/ConfirmDelete";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, FilterTabs, ListCard, Pager, SearchBox, pageOf, urlWith } from "@/components/dash/Table";

export const metadata = { title: "Users" };
const PER = 25;
const ROLES = ["customer", "seller", "admin", "hub_staff"] as const;
const icon = "grid h-9 w-9 place-items-center rounded-lg text-dash-muted hover:bg-dash-subtle hover:text-dash-accent max-md:h-11 max-md:w-11";
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export default async function AdminUsers({ searchParams }: { searchParams: { q?: string; role?: string; page?: string } }) {
  const me = await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const role = (ROLES as readonly string[]).includes(searchParams.role ?? "") ? (searchParams.role as (typeof ROLES)[number]) : undefined;
  const page = pageOf(searchParams.page);
  const search = q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {};
  const where = { ...(role ? { role } : {}), ...search };
  const [rows, total, counts] = await Promise.all([
    db.user.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, seller: { select: { id: true, shopName: true } }, _count: { select: { orders: true } } } }),
    db.user.count({ where }),
    Promise.all([db.user.count({ where: search }), ...ROLES.map((r) => db.user.count({ where: { ...search, role: r } }))]),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (o: { role?: string | null; page?: number }) => urlWith("/admin/users", { role: o.role === null ? undefined : o.role ?? role, q, page: o.page });
  return (
    <div>
      <PageHeader title="Users" description="Customers, sellers and admins. Open someone to see their orders and addresses, or edit their details." />
      <ListCard
        toolbar={<>
          <FilterTabs label="Filter by role" items={[{ key: "all", label: "Everyone", href: link({ role: null }), count: counts[0], active: !role }, ...ROLES.map((r, i) => ({ key: r, label: r === "hub_staff" ? "Hub staff" : `${r[0].toUpperCase()}${r.slice(1)}s`, href: link({ role: r }), count: counts[i + 1], active: role === r }))]} />
          <SearchBox action="/admin/users" value={q} label="Search users" placeholder="Name, email or mobile" keep={{ role }} />
        </>}
        footer={<Pager page={page} pages={pages} total={total} unit="people" href={(p) => link({ page: p })} />}
      >
        <DataTable
          minWidth={860}
          caption="Users"
          cols={[{ label: "Name", main: true }, { label: "Mobile" }, { label: "Role" }, { label: "Orders", align: "right" }, { label: "Joined" }, { label: "Actions", align: "right" }]}
          empty={<EmptyState icon={UserSearch} title={q ? "Nobody matches that search" : "No users yet"} text={q ? "Search by name, email or mobile number." : undefined} />}
          rows={rows.map((u) => {
            const gone = u.email.endsWith("@deleted.invalid");
            return {
              key: u.id,
              className: gone ? "opacity-60" : "",
              cells: [
                <Link key="n" href={`/admin/users/${u.id}`} className="flex min-h-11 items-center gap-3 text-dash-ink hover:text-dash-accent">
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-[12px] font-extrabold text-dash-accent">{initials(u.name)}</span>
                  <span className="min-w-0"><span className="block truncate font-semibold">{u.name}</span><span className="block truncate text-[12px] text-dash-muted">{u.email}</span></span>
                </Link>,
                u.phone ?? <span key="p" className="text-dash-muted">—</span>,
                <span key="r" className="inline-flex flex-col items-end gap-0.5 md:items-start"><Badge tone={gone ? "muted" : u.role === "admin" ? "danger" : u.role === "seller" ? "info" : "accent"}>{gone ? "Deleted" : u.role === "hub_staff" ? "Hub staff" : u.role[0].toUpperCase() + u.role.slice(1)}</Badge>{u.seller ? <span className="text-[11px] text-dash-muted">{u.seller.shopName}</span> : null}</span>,
                u._count.orders,
                day(u.createdAt),
                <div key="a" className="flex justify-end gap-0.5">
                  <Link href={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} title="View" className={icon}><Eye aria-hidden="true" className="h-4 w-4" /></Link>
                  {gone ? null : <Link href={`/admin/users/${u.id}/edit`} aria-label={`Edit ${u.name}`} title="Edit" className={icon}><Pencil aria-hidden="true" className="h-4 w-4" /></Link>}
                  {u.role === "customer" && !u.seller && u.id !== Number(me.id) && !gone
                    ? <ConfirmDelete compact endpoint={`/api/admin/users/${u.id}`} name={u.name} title="Delete this customer?" message="Their name, email, mobile, addresses, reviews and cart are removed for good. Past orders stay for the shop's records, without their personal details." done="Customer deleted" />
                    : <span className="w-9" aria-hidden="true" />}
                </div>,
              ],
            };
          })}
        />
      </ListCard>
    </div>
  );
}
