import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import ItemRequestForm from "@/components/support/ItemRequestForm";

export const metadata = { title: "Request an item" };

export default async function RequestItem() {
  const user = await requireUser();
  const me = await db.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } });
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div><Link href="/account/support" className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Help &amp; support</Link><h1 className="mt-1 text-[24px] font-extrabold text-dash-ink">Request an item</h1><p className="text-[13px] text-dash-muted">Can&apos;t find what you need? Tell us and we will ask our sellers.</p></div>
      <div className="rounded-3xl bg-dash-surface p-5 shadow-sm ring-1 ring-black/5 sm:p-7"><ItemRequestForm name={me?.name ?? ""} email={me?.email ?? ""} phone={me?.phone ?? ""} /></div>
    </div>
  );
}
