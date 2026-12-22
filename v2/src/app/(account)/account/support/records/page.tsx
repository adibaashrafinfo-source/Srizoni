import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import LocalDate from "@/components/layout/LocalDate";

export const metadata = { title: "Customer support records" };

export default async function SupportRecords() {
  const user = await requireUser();
  const me = await db.user.findUnique({ where: { id: user.id }, select: { email: true } });
  const rows = me ? await db.contactMessage.findMany({ where: { email: me.email }, orderBy: { createdAt: "desc" }, take: 50 }) : [];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div><Link href="/account/support" className="inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Help &amp; support</Link><h1 className="mt-1 text-[24px] font-extrabold text-srizoni-ink">Customer support records</h1><p className="text-[13px] text-srizoni-muted">Messages you sent us. We reply to your email.</p></div>
      {rows.length === 0 ? <div className="rounded-2xl bg-white p-10 text-center shadow-sm ring-1 ring-black/5 text-sm text-srizoni-muted shadow-sm ring-1 ring-black/5">No messages yet. <Link href="/account/support/contact" className="font-semibold">Contact us</Link></div> : (
        <ul className="space-y-3">{rows.map((m) => (
          <li key={m.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[12px] text-srizoni-muted"><LocalDate value={m.createdAt} style="datetime" /></span><span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${m.handledAt ? "bg-srizoni-green/10 text-srizoni-green" : "bg-srizoni-gold/15 text-srizoni-gold-aa"}`}>{m.handledAt ? "Answered" : "Waiting for a reply"}</span></div>
            <p className="mt-2 whitespace-pre-line text-[14px]">{m.message}</p>
          </li>))}
        </ul>
      )}
    </div>
  );
}
