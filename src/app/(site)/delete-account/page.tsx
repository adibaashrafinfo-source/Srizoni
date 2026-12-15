import Link from "next/link";
import StaticPage from "@/components/static/StaticPage";
import ContactLine from "@/components/static/ContactLine";

// This URL is what app stores ask for as the "how do I delete my account" page.
export const metadata = { title: "Delete your account" };

export default function DeleteAccountPage({ searchParams }: { searchParams: { done?: string } }) {
  if (searchParams.done) {
    return (
      <StaticPage title="Your account has been deleted">
        <p>Your name, email, mobile number, delivery details and reviews have been removed, and you have been signed out. Thank you for shopping with Srizoni.com.</p>
        <p>
          <Link href="/">Back to the shop</Link>
        </p>
      </StaticPage>
    );
  }
  return (
    <StaticPage title="Delete your account">
      <p>You can delete your Srizoni.com account yourself, from the website or the Srizoni app:</p>
      <ol>
        <li>
          <Link href="/login?callbackUrl=/account/settings">Sign in</Link> to your account.
        </li>
        <li>Open <strong>Account</strong>, then <strong>Settings</strong>.</li>
        <li>In <strong>Delete account</strong>, enter your password, type DELETE and press the button.</li>
      </ol>

      <h2>What is removed</h2>
      <ul>
        <li>Your name, email address, mobile number and password.</li>
        <li>The name, phone and address on your past orders.</li>
        <li>Every address saved in your account.</li>
        <li>Your product reviews.</li>
        <li>Contact-form messages you sent from your account email.</li>
      </ul>

      <h2>What stays</h2>
      <ul>
        <li>
          The orders themselves: items, amounts and dates, without your details. The shop and its stores need these for their accounts.
        </li>
      </ul>

      <h2>Good to know</h2>
      <ul>
        <li>It cannot be undone.</li>
        <li>If an order is still on its way, wait until it is delivered or cancelled first.</li>
        <li>Store owners and admins: your account is closed by the shop team, because payouts depend on it. Contact <ContactLine />.</li>
        <li>
          Cannot sign in? Use <Link href="/forgot-password">Forgot password</Link> first, then delete the account. Or contact <ContactLine />.
        </li>
      </ul>
      <p>
        More on what we keep: <Link href="/privacy">Privacy policy</Link>.
      </p>
    </StaticPage>
  );
}
