import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Footer from "@/components/home/Footer";
import AccountNav from "@/components/account/AccountNav";
import { isDemoMode } from "@/lib/demo";
import { demoCustomer } from "@/lib/demo-account";

/**
 * The customer dashboard frame: who you are and the section menu on the left,
 * the page on the right, then the storefront footer. The pages inside render
 * only their own content. src/middleware.ts keeps signed-out visitors out;
 * with no database it lets the sample account through as a read-only preview.
 */
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  let name = demoCustomer.name;
  let email = demoCustomer.email;
  if (!isDemoMode) {
    const user = (await getServerSession(authOptions))?.user as { name?: string | null; email?: string | null } | undefined;
    name = user?.name ?? "Your account";
    email = user?.email ?? "";
  }

  return (
    <>
      <div className="container acct">
        {isDemoMode ? (
          <p className="acct__preview" role="status">
            <strong>Design preview.</strong> Sample customer and orders only. Nothing here is real or can be changed until the database is connected.
          </p>
        ) : null}
        <div className="acct__grid">
          <AccountNav name={name} email={email} preview={isDemoMode} />
          <main className="acct__main account" id="account-main">
            {children}
          </main>
        </div>
      </div>
      <Footer />
    </>
  );
}
