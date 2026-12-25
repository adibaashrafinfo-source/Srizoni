import Link from "next/link";
import StaticPage from "@/components/static/StaticPage";
import { pageMeta } from "@/lib/seo";
import ContactLine from "@/components/static/ContactLine";

// TODO(legal): describes what the code does today. The owner (or a lawyer) must review it and add any wording Bangladesh law requires.
export const metadata = pageMeta({ title: "Privacy policy", description: "What Srizoni.com keeps about you when you shop, why we keep it, who sees it, and how to have it removed.", path: "/privacy" });

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy policy">
      <p className="text-srizoni-muted">Last updated: 15 December 2026</p>
      <p>This page explains what Srizoni.com keeps about you when you shop with us, why, and how you can have it removed.</p>
      <h2>What we keep</h2>
      <ul>
        <li>Your name, email address and (if you give one) mobile number, and a scrambled form of your password. We cannot read your password. If you sign in with Google or Facebook we get your name and email from them.</li>
        <li>For each order: the name, phone number and address you want it delivered to, the items, the amounts, and the date.</li>
        <li>For bKash or Nagad payments: the transaction ID and the number you paid from, so we can match your payment.</li>
        <li>Reviews you write.</li>
        <li>If you spin the prize wheel: the email or mobile number you type, your internet address, the prize and its one-time code. We keep this so each person spins only once, and we may send you Srizoni offers at that address.</li>
        <li>Messages you send through the Contact form: your name, email, optional mobile number and the message.</li>
        <li>A few small cookies and saved settings on your device: one remembers your shopping cart, the others keep you signed in, and one remembers whether you already saw the prize wheel. We do not use advertising or tracking cookies.</li>
      </ul>
      <h2>Why we keep it</h2>
      <ul>
        <li>To run your account, take your orders and get them to you.</li>
        <li>To check your payment and, for cash on delivery, to collect it.</li>
        <li>To send you password reset emails and order messages.</li>
        <li>To keep the shop&apos;s accounts and settle payments with sellers.</li>
      </ul>
      <h2>Who sees it</h2>
      <ul>
        <li>The seller you buy from sees your name, phone and delivery address for the items it sells, so it can pack and ship them.</li>
        <li>The courier company gets the same delivery details for the parcel it carries.</li>
        <li>Srizoni.com staff see your account and orders to support you.</li>
        <li>We do not sell your details.</li>
      </ul>
      <h2>Deleting your account</h2>
      <p>You can delete your account yourself, any time: sign in, open Account, then Delete my account. Details are on the <Link href="/delete-account">Delete your account</Link> page. Deleting removes your name, email, mobile number, delivery details on past orders, your reviews and any Contact-form messages sent from your email. The orders themselves (items, amounts, dates) stay in our records without your details, because the shop and its sellers need them for their accounts.</p>
      <h2>Contact</h2>
      <p>Questions about your data: <ContactLine />.</p>
    </StaticPage>
  );
}
