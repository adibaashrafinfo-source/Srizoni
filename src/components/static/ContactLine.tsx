import Link from "next/link";
import { contactInfo, type ContactInfo } from "@/lib/contact";
import { loadSiteContent } from "@/lib/site";

/** One line saying how to reach the shop, from the details the admin entered. Falls back to the Contact page link. */
export function ContactLineView({ c }: { c: ContactInfo }) {
  const parts: React.ReactNode[] = [];
  if (c.email) parts.push(c.emailHref ? <a key="e" href={c.emailHref}>{c.email}</a> : <span key="e">{c.email}</span>);
  if (c.phone) parts.push(c.phoneHref ? <a key="p" href={c.phoneHref}>{c.phone}</a> : <span key="p">{c.phone}</span>);
  if (parts.length === 0) return <Link href="/contact">Contact us</Link>;
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 ? " or " : ""}
          {part}
        </span>
      ))}{" "}
      (<Link href="/contact">all contact details</Link>)
    </>
  );
}

export default async function ContactLine() {
  const { settings } = await loadSiteContent();
  return <ContactLineView c={contactInfo(settings)} />;
}
