import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import DeleteForm from "./DeleteForm";

export const metadata = { title: "Delete account" };
export const dynamic = "force-dynamic";

export default async function DeleteAccountPage() {
  const user = await requireUser();
  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true, role: true, seller: { select: { id: true } } } });
  const blocked = !row || row.role !== "customer" || !!row.seller;
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
      <h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">Delete your account</h1>
      <p className="mt-2 text-[14px] leading-7">This removes your name, email, mobile number, saved cart, reviews and the delivery details on your past orders. The orders themselves (items, amounts, dates) stay without your details. It cannot be undone. More in the <Link href="/delete-account" className="font-semibold">account deletion page</Link> and <Link href="/privacy" className="font-semibold">privacy policy</Link>.</p>
      <div className="mt-5">
        {blocked ? <p className="rounded-lg bg-dash-subtle p-4 text-[14px]">Seller and admin accounts are closed by the shop team because payouts depend on them. Please <Link href="/contact" className="font-semibold">contact us</Link>.</p> : <DeleteForm needsPassword={!!row?.passwordHash} />}
      </div>
    </div>
  );
}
