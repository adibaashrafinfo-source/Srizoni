import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import ProfileForms from "./ProfileForms";

export const metadata = { title: "Profile & password" };

export default async function ProfilePage() {
  const user = await requireUser();
  const row = await db.user.findUnique({ where: { id: user.id }, select: { name: true, phone: true, email: true, passwordHash: true } });
  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">Profile &amp; password</h1>
      <ProfileForms name={row?.name ?? ""} phone={row?.phone ?? ""} email={row?.email ?? ""} hasPassword={!!row?.passwordHash} />
    </div>
  );
}
