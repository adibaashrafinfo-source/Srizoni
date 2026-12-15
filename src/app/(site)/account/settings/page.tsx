import Link from "next/link";
import { redirect } from "next/navigation";
import ProfileForm from "@/components/account/ProfileForm";
import PasswordForm from "@/components/account/PasswordForm";
import DeleteAccountForm from "@/components/account/DeleteAccountForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import { demoCustomer } from "@/lib/demo-account";
import { getSessionUserId } from "@/lib/customer";

/**
 * Account settings (UI-14): your name, mobile number and password. Guarded by
 * src/middleware.ts (any signed-in role); every query is scoped by the session's
 * user id, never by anything in the URL.
 */
export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  if (isDemoMode) {
    return (
      <>
        <div className="account__head">
          <h1 className="account__title">Account settings</h1>
        </div>
        <section className="portal-panel" aria-labelledby="profile-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="profile-heading">Your details</h2>
          </div>
          <dl className="order-facts">
            <dt>Name</dt>
            <dd>{demoCustomer.name}</dd>
            <dt>Mobile number</dt>
            <dd>{demoCustomer.phone}</dd>
            <dt>Email</dt>
            <dd>{demoCustomer.email}</dd>
          </dl>
          <p className="portal-form__hint">Editing and password change switch on once the database is connected.</p>
        </section>
      </>
    );
  }

  const userId = await getSessionUserId();
  if (!userId) redirect("/login?callbackUrl=/account/settings");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true, role: true } });
  if (!user) redirect("/login?callbackUrl=/account/settings");

  return (
    <>
      <div className="account__head">
          <h1 className="account__title">Account settings</h1>
          <Link className="btn btn--outline" href="/account/orders">
            My orders
          </Link>
        </div>

        <section className="portal-panel" aria-labelledby="profile-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="profile-heading">
              Your details
            </h2>
          </div>
          <ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} />
        </section>

        <section className="portal-panel" aria-labelledby="password-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="password-heading">
              Password
            </h2>
          </div>
          <PasswordForm />
        </section>

        <section className="portal-panel" aria-labelledby="delete-heading">
          <div className="portal-panel__head">
            <h2 className="portal-panel__title" id="delete-heading">
              Delete account
            </h2>
          </div>
          {user.role === "CUSTOMER" ? (
            <>
              <p className="portal-form__hint">
                This removes your name, email, mobile number, delivery details and reviews, and cannot be undone. Orders stay on record without your
                details. You cannot delete the account while an order is still on its way. <Link href="/privacy">Privacy policy</Link>
              </p>
              <DeleteAccountForm />
            </>
          ) : (
            <p className="portal-form__hint">
              Store and admin accounts are closed by the shop team, because payouts depend on them. <Link href="/contact">Contact support</Link>.
            </p>
          )}
        </section>
    </>
  );
}
