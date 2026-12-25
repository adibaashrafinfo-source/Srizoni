import Link from "next/link";
import StaticPage from "@/components/static/StaticPage";
import { pageMeta } from "@/lib/seo";
import { supportInfo } from "@/lib/support";
import ContactForm from "./ContactForm";

export const metadata = pageMeta({ title: "Contact us", description: "Contact Srizoni about an order, a payment, a return or your account. Send us a message and we reply by email.", path: "/contact" });

export default function ContactPage({ searchParams }: { searchParams: { subject?: string } }) {
  const subject = typeof searchParams.subject === "string" ? searchParams.subject.slice(0, 120) : "";
  const s = supportInfo();
  return (
    <StaticPage title="Contact us" intro="Questions about an order, a payment or your account? Send us a message and we will reply by email.">
      {s.email || s.phone ? (
        <ul>
          {s.email ? <li>Email: <a href={`mailto:${s.email}`}>{s.email}</a></li> : null}
          {s.phone ? <li>Phone: <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></li> : null}
          {s.hours ? <li>Hours: {s.hours}</li> : null}
        </ul>
      ) : null}
      <h2>Before you write</h2>
      <ul>
        <li><b>Where is my order?</b> The latest step is on the order page. See <Link href="/track-order">Track your order</Link>.</li>
        <li><b>Returning something?</b> Start it from the order page. See the <Link href="/returns">Return &amp; refund policy</Link>.</li>
        <li><b>Writing about an order?</b> Include the order number, and for bKash or Nagad the transaction ID. It helps us answer in one go.</li>
      </ul>
      <p>Please never send your password, PIN or a one-time code.</p>
      <h2>Send a message</h2>
      <ContactForm initialMessage={subject ? `${subject}\n\n` : ""} />
    </StaticPage>
  );
}
