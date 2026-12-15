import { redirect } from "next/navigation";
import AddressManager from "@/components/account/AddressManager";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { getSessionUserId } from "@/lib/customer";
import { MAX_ADDRESSES } from "@/lib/address-input";
import { demoAddresses } from "@/lib/demo-account";

/**
 * Saved delivery addresses: the person's own, default first. The query is scoped by the
 * session's user id, never by anything in the URL. Checkout offers these.
 */
export const dynamic = "force-dynamic";
export const metadata = { title: "My addresses" };

export default async function AddressesPage() {
  if (isDemoMode) {
    return (
      <>
        <div className="account__head">
          <h1 className="account__title">My addresses</h1>
        </div>
        <ul className="address-list__items">
          {demoAddresses.map((a) => (
            <li key={a.id} className={a.isDefault ? "address-card is-default" : "address-card"}>
              <div className="address-card__head">
                <strong>{a.label}</strong>
                {a.isDefault ? <span className="address-card__badge">Default</span> : null}
              </div>
              <p className="address-card__who">
                {a.name} · {a.phone}
              </p>
              <p className="address-card__text">{a.address}</p>
            </li>
          ))}
        </ul>
        <p className="portal-form__hint">Adding and editing switch on once the database is connected.</p>
      </>
    );
  }

  const userId = await getSessionUserId();
  if (!userId) redirect("/login?callbackUrl=/account/addresses");
  const rows = await prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: { id: true, label: true, name: true, phone: true, address: true, isDefault: true },
  });

  return (
    <>
      <div className="account__head">
        <h1 className="account__title">My addresses</h1>
      </div>
      <p className="portal-form__hint">Saved delivery addresses appear at checkout, so you do not retype them. You can save up to {MAX_ADDRESSES}.</p>
      <AddressManager addresses={rows} max={MAX_ADDRESSES} />
    </>
  );
}
