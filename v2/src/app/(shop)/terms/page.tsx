import Link from "next/link";
import StaticPage from "@/components/static/StaticPage";
import { pageMeta } from "@/lib/seo";
import ContactLine from "@/components/static/ContactLine";

// TODO(legal): plain-language draft. The owner (or a lawyer) must review it before launch.
export const metadata = pageMeta({ title: "Terms of use", description: "The rules for shopping and selling on Srizoni.com: your account, orders, payments, returns and what sellers are responsible for.", path: "/terms" });

export default function TermsPage() {
  return (
    <StaticPage title="Terms of use">
      <p className="text-srizoni-muted">Last updated: 15 December 2026</p>
      <p>Srizoni.com is a marketplace: independent sellers list products, and you buy from them through one cart and one checkout. By using the site you agree to these terms.</p>
      <h2>Your account</h2>
      <p>Give true details and keep your password private. You are responsible for what happens under your account. You can delete it any time (see <Link href="/delete-account">Delete your account</Link>).</p>
      <h2>Orders and prices</h2>
      <p>Prices are in Bangladeshi taka. We check price and stock again when you place the order; if something changed we show you the new price before you confirm. An order is accepted once we confirm it.</p>
      <h2>Payment</h2>
      <p>You can pay by cash on delivery, bKash or Nagad. For bKash and Nagad, send the amount to the number shown at checkout and enter the transaction ID; our team checks it before confirming the payment. A wrong or reused transaction ID may delay or cancel the order.</p>
      <h2>Delivery, returns and refunds</h2>
      <p>See <Link href="/shipping">Shipping info</Link> and <Link href="/returns">Return &amp; refund policy</Link>.</p>
      <h2>Sellers</h2>
      <p>Sellers are responsible for their listings, stock and the goods they ship. Sellers are paid after delivery, minus the marketplace commission agreed with them.</p>
      <h2>Acceptable use</h2>
      <p>Do not misuse the site: no fake orders or reviews, no attempts to break into accounts or disrupt the service.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: <ContactLine />. See also the <Link href="/privacy">Privacy policy</Link>.</p>
    </StaticPage>
  );
}
