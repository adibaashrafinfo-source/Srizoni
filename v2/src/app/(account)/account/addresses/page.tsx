import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import T from "@/components/layout/T";
import AddressBook from "@/components/portal/AddressBook";

export const metadata = { title: "Saved addresses" };

export default async function AddressesPage() {
  const user = await requireUser();
  const addresses = await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { id: "asc" }], select: { id: true, label: true, fullName: true, phone: true, division: true, district: true, address: true, isDefault: true } });
  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-[24px] font-extrabold tracking-tight text-dash-ink"><T k="Saved addresses" /></h1>
      <p className="mb-4 text-[13px] text-dash-muted"><T k="Save up to 5 delivery addresses. Pick one at checkout to fill the form in one tap." /></p>
      <AddressBook initial={addresses} />
    </div>
  );
}
