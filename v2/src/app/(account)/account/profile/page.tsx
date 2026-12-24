import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import T from "@/components/layout/T";
import ProfileForms from "./ProfileForms";

export const metadata = { title: "Profile & password" };

export default async function ProfilePage() {
  const user = await requireUser();
  const row = await db.user.findUnique({ where: { id: user.id }, select: { name: true, phone: true, email: true, passwordHash: true } });
  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink"><T k="Profile & password" /></h1>
      <ProfileForms name={row?.name ?? ""} phone={row?.phone ?? ""} email={row?.email ?? ""} hasPassword={!!row?.passwordHash} />
    </div>
  );
}
