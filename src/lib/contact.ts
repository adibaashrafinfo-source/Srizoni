import { normaliseBdMobile } from "@/lib/phone";

/** Splits admin-written text into paragraphs: a blank line starts a new one. Nothing is treated as HTML. */
export function paragraphs(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export type ContactInfo = {
  intro: string;
  email: string;
  emailHref: string | null;
  phone: string;
  phoneHref: string | null;
  whatsapp: string;
  whatsappHref: string | null;
  address: string;
  hours: string;
  /** True when no way to reach the shop has been entered yet. */
  isEmpty: boolean;
};

type Settings = Record<string, string>;

/** "+880 1712-345678" -> "+8801712345678" for tel: links. */
function telDigits(v: string): string {
  const plus = v.trim().startsWith("+") ? "+" : "";
  return plus + v.replace(/\D/g, "");
}

/** Contact details as the Contact page and policy pages show them, with safe links. */
export function contactInfo(settings: Settings): ContactInfo {
  const get = (k: string) => (settings[k] ?? "").trim();
  const email = get("contact.email");
  const phone = get("contact.phone");
  const whatsapp = get("contact.whatsapp");
  const wa = whatsapp ? normaliseBdMobile(whatsapp) : null;
  const info = {
    intro: get("contact.intro"),
    email,
    emailHref: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : null,
    phone,
    phoneHref: phone ? `tel:${telDigits(phone)}` : null,
    whatsapp,
    // Only Bangladesh mobile numbers can be turned into a wa.me link; anything else shows as plain text.
    whatsappHref: wa ? `https://wa.me/88${wa}` : null,
    address: get("contact.address"),
    hours: get("contact.hours"),
  };
  return { ...info, isEmpty: !(email || phone || whatsapp || info.address) };
}
