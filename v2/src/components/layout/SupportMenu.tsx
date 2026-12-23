"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { CircleHelp, FileText, Headset, Lock, MessageCircle, ShieldCheck } from "lucide-react";
import HoverMenu from "@/components/layout/HoverMenu";

/** The header's Support menu: the help centre, safety, contact, purchase protection, privacy and terms. */
export default function SupportMenu({ compact }: { compact: boolean }) {
  const { data: session } = useSession();
  const inApp = !!session?.user; // signed in: the help centre inside the dashboard; otherwise the public pages
  const items = [
    { href: inApp ? "/account/support" : "/support", label: "Support center", icon: Headset },
    { href: "/safety", label: "Safety center", icon: ShieldCheck },
    { href: inApp ? "/account/support/contact" : "/contact", label: "Contact us", icon: MessageCircle },
    { href: "/purchase-protection", label: "Srizoni purchase protection", icon: ShieldCheck },
    { href: "/privacy", label: "Privacy policy", icon: Lock },
    { href: "/terms", label: "Terms of use", icon: FileText },
  ];
  return (
    <HoverMenu
      id="support-menu"
      label="Support"
      className="hidden xl:block"
      panelClassName="w-[min(300px,92vw)]"
      trigger={<span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${compact ? "text-white hover:bg-white/10" : "text-srizoni-navy hover:bg-srizoni-bg"}`}><CircleHelp size={18} aria-hidden="true" />Support</span>}
    >
      {(close) => (
        <ul className="rounded-xl border border-[#eee] bg-white py-2 text-srizoni-ink shadow-2xl">
          {items.map(({ href, label, icon: Icon }) => <li key={label}><Link href={href} onClick={close} className="flex items-center gap-3 px-5 py-3 text-[15px] text-srizoni-ink hover:bg-srizoni-bg hover:text-srizoni-ink"><Icon size={19} className="text-srizoni-muted" aria-hidden="true" />{label}</Link></li>)}
        </ul>
      )}
    </HoverMenu>
  );
}
