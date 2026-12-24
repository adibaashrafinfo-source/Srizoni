import { requireAdmin } from "@/lib/guard";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { db } from "@/lib/db";
import ConfirmDelete from "@/components/portal/ConfirmDelete";

const icon = "grid h-8 w-8 place-items-center rounded-lg text-dash-muted hover:bg-srizoni-bg hover:text-srizoni-navy";

export const metadata = { title: "Users" };
const PER = 25;
const ROLES = ["customer", "seller", "admin"] as const;

export default async function AdminUsers({ searchParams }: { searchParams: { q?: string; role?: string; page?: string } }) {
  const me = await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const q = searchParams.q?.trim().slice(0, 100) || undefined;
  const role = (ROLES as readonly string[]).includes(searchParams.role ?? "") ? (searchParams.role as (typeof ROLES)[number]) : undefined;
  const page = Math.min(500, Math.max(1, Math.floor(Number(searchParams.page)) || 1));
  const where = { ...(role ? { role } : {}), ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] } : {}) };
  const [rows, total] = await Promise.all([
    db.user.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * PER, take: PER, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, seller: { select: { id: true } }, _count: { select: { orders: true } } } }),
    db.user.count({ where }),
  ]);
  const href = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); const m = { q, role, ...o }; for (const [k, v] of Object.entries(m)) if (v) p.set(k, v); const s = p.toString(); return `/admin/users${s ? `?${s}` : ""}`; };
  const pages = Math.max(1, Math.ceil(total / PER));
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Users <span className="text-[13px] font-medium text-dash-muted">({total})</span></h1>
      <form className="mb-4 flex flex-wrap gap-2 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4">
        <input name="q" defaultValue={q} placeholder="Name, email or mobile" className="min-w-0 flex-1 rounded-lg border border-[#ddd] px-3 py-2 text-sm" />
        <select name="role" defaultValue={role ?? ""} className="rounded-lg border border-[#ddd] px-3 py-2 text-sm"><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
        <button className="rounded-full bg-srizoni-navy px-6 py-2 text-sm font-bold text-white hover:bg-srizoni-navy-dark">Filter</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Name", "Email", "Mobile", "Role", "Orders", "Joined", "Actions"].map((h) => <th key={h} className={`px-4 py-3 font-semibold ${h === "Actions" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className="px-4 py-3 font-semibold"><Link href={`/admin/users/${u.id}`} className="hover:text-srizoni-navy">{u.name}</Link></td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.phone ?? "—"}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${u.role === "admin" ? "bg-srizoni-pink/10 text-srizoni-pink" : u.role === "seller" ? "bg-srizoni-blue/10 text-srizoni-blue" : "bg-srizoni-bg text-dash-muted"}`}>{u.role}</span></td>
                <td className="px-4 py-3">{u._count.orders}</td><td className="px-4 py-3">{u.createdAt.toLocaleDateString("en-GB")}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} title="View" className={icon}><Eye aria-hidden="true" className="h-4 w-4" /></Link>
                    {u.email.endsWith("@deleted.invalid") ? null : <Link href={`/admin/users/${u.id}/edit`} aria-label={`Edit ${u.name}`} title="Edit" className={icon}><Pencil aria-hidden="true" className="h-4 w-4" /></Link>}
                    {u.role === "customer" && !u.seller && u.id !== Number(me.id) && !u.email.endsWith("@deleted.invalid")
                      ? <ConfirmDelete compact endpoint={`/api/admin/users/${u.id}`} name={u.name} title="Delete this customer?" message="Their name, email, mobile, addresses, reviews and cart are removed for good. Past orders stay for the shop's records, without their personal details." done="Customer deleted" />
                      : <span className="w-8" aria-hidden="true" />}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 ? <tr><td colSpan={7} className="px-4 py-8 text-center text-dash-muted">No users found.</td></tr> : null}
          </tbody>
        </table>
      </div>
      {pages > 1 ? <div className="mt-4 flex items-center justify-center gap-3 text-[13px]">{page > 1 ? <Link href={href({ page: String(page - 1) })}>← Previous</Link> : null}<span>Page {page} of {pages}</span>{page < pages ? <Link href={href({ page: String(page + 1) })}>Next →</Link> : null}</div> : null}
    </div>
  );
}
