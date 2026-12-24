import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { supportInfo } from "@/lib/support";
import ContactForm from "@/app/(shop)/contact/ContactForm";

export const metadata = { title: "Contact us" };

export default async function AccountContact({ searchParams }: { searchParams: { subject?: string } }) {
  const user = await requireUser();
  const me = await db.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } });
  const s = supportInfo();
  const subject = typeof searchParams.subject === "string" ? searchParams.subject.slice(0, 120) : "";
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div><Link href="/account/support" className="tap inline-flex items-center gap-1 text-[13px] font-semibold"><ArrowLeft size={14} aria-hidden="true" /> Help &amp; support</Link><h1 className="mt-1 text-[24px] font-extrabold text-dash-ink">Contact us</h1><p className="text-[13px] text-dash-muted">Tell us what happened and we will reply by email.{s.hours ? ` Support hours: ${s.hours}.` : ""}</p></div>
      <div className="rounded-3xl bg-dash-surface p-5 shadow-sm ring-1 ring-black/5 sm:p-7"><ContactForm initialMessage={subject ? `${subject}\n\n` : ""} defaults={{ name: me?.name ?? "", email: me?.email ?? "", phone: me?.phone ?? "" }} /></div>
      {s.email || s.phone ? <p className="text-center text-[13px] text-dash-muted">{s.email ? <>Email <a href={`mailto:${s.email}`} className="font-semibold">{s.email}</a></> : null}{s.email && s.phone ? " · " : ""}{s.phone ? <>Phone <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="font-semibold">{s.phone}</a></> : null}</p> : null}
    </div>
  );
}
