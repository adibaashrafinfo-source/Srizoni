import StaticPage from "@/components/static/StaticPage";
import { supportInfo } from "@/lib/support";
import ContactForm from "./ContactForm";

export const metadata = { title: "Contact us" };

export default function ContactPage({ searchParams }: { searchParams: { subject?: string } }) {
  const subject = typeof searchParams.subject === "string" ? searchParams.subject.slice(0, 120) : "";
  const s = supportInfo();
  return (
    <StaticPage title="Contact us">
      <p>Questions about an order, a payment or your account? Send us a message and we will reply by email.</p>
      {s.email || s.phone ? (
        <ul>
          {s.email ? <li>Email: <a href={`mailto:${s.email}`}>{s.email}</a></li> : null}
          {s.phone ? <li>Phone: <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></li> : null}
          {s.hours ? <li>Hours: {s.hours}</li> : null}
        </ul>
      ) : null}
      <ContactForm initialMessage={subject ? `${subject}\n\n` : ""} />
    </StaticPage>
  );
}
