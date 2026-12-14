import Link from "next/link";
import { redirect } from "next/navigation";
import Footer from "@/components/home/Footer";
import ProfileForm from "@/components/account/ProfileForm";
import PasswordForm from "@/components/account/PasswordForm";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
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
        <main className="container account">
          <h1 className="account__title">Account settings</h1>
          <div className="portal-notice" role="status">
            <p className="portal-notice__body">Preview mode: there are no accounts. Connect a database to try this.</p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const userId = await getSessionUserId();
  if (!userId) redirect("/login?callbackUrl=/account/settings");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true } });
  if (!user) redirect("/login?callbackUrl=/account/settings");

  return (
    <>
      <main className="container account">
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
      </main>
      <Footer />
    </>
  );
}
