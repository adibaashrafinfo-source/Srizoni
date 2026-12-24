import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import UserEditForm from "@/components/portal/UserEditForm";

export const metadata = { title: "Edit customer" };

export default async function AdminEditUser({ params }: { params: { id: string } }) {
  await requireAdmin();
  const id = /^\d{1,9}$/.test(params.id) ? Number(params.id) : -1;
  const u = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, phone: true, role: true } });
  if (!u) notFound();
  return (
    <div className="max-w-xl">
      <Link href={`/admin/users/${u.id}`} className="tap text-[13px] font-semibold text-dash-accent">← {u.name}</Link>
      <h1 className="mb-4 mt-1 text-[24px] font-extrabold tracking-tight text-dash-ink">Edit {u.role === "customer" ? "customer" : u.role}</h1>
      {u.email.endsWith("@deleted.invalid") ? <p className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6 text-sm text-dash-muted">This account was deleted and can't be edited.</p> : <UserEditForm id={u.id} initial={{ name: u.name, email: u.email, phone: u.phone ?? "" }} />}
    </div>
  );
}
