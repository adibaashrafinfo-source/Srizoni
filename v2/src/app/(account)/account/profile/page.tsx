import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import T from "@/components/layout/T";
import ProfileForms from "./ProfileForms";
import Link from "next/link";
import PageHeader from "@/components/dash/PageHeader";

export const metadata = { title: "Profile & password" };

export default async function ProfilePage() {
  const user = await requireUser();
  const row = await db.user.findUnique({ where: { id: user.id }, select: { name: true, phone: true, email: true, passwordHash: true } });
  return (
    <div className="space-y-4">
      <PageHeader title={<T k="Profile & password" />} description="Your name and mobile go on new orders; the courier calls this number." />
      <ProfileForms name={row?.name ?? ""} phone={row?.phone ?? ""} email={row?.email ?? ""} hasPassword={!!row?.passwordHash} />
      <section aria-labelledby="danger-h" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dash-danger/25 bg-dash-surface p-5 shadow-dash-xs">
        <div><h2 id="danger-h" className="text-[16px] font-bold">Delete account</h2><p className="text-[13px] text-dash-muted">Removes your name, contact details, addresses and reviews. Orders stay for the shop&apos;s records.</p></div>
        <Link href="/account/delete" className="inline-flex h-11 items-center rounded-xl border border-dash-danger/30 px-4 text-[14px] font-bold text-dash-danger hover:bg-dash-danger-soft hover:text-dash-danger sm:h-10">Delete my account</Link>
      </section>
    </div>
  );
}
