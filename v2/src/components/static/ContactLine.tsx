import Link from "next/link";
import { supportInfo } from "@/lib/support";

/** One line saying how to reach the shop; always ends with a link to the Contact page. */
export default function ContactLine() {
  const { email, phone } = supportInfo();
  const parts: React.ReactNode[] = [];
  if (email) parts.push(<a key="e" href={`mailto:${email}`}>{email}</a>);
  if (phone) parts.push(<a key="p" href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>);
  if (parts.length === 0) return <Link href="/contact">Contact us</Link>;
  return <>{parts.map((p, i) => <span key={i}>{i > 0 ? " or " : ""}{p}</span>)} (<Link href="/contact">all contact details</Link>)</>;
}
