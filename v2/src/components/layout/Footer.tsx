import Image from "next/image";
import Link from "next/link";
import T from "./T";
import { Apple, Facebook, Instagram, Play, Youtube, Twitter } from "lucide-react";

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Company info", links: [["About Srizoni", "/about"], ["Careers", "/careers"], ["Sell on Srizoni", "/sell"], ["Terms of use", "/terms"], ["Privacy policy", "/privacy"]] },
  { title: "Customer service", links: [["Return & refund policy", "/returns"], ["Shipping info", "/shipping"], ["Price adjustment", "/price-adjustment"], ["Report a problem", "/support"]] },
  { title: "Help", links: [["Support center", "/support"], ["Track your order", "/account/orders"], ["Payment methods", "/payments"], ["Contact us", "/contact"]] },
];

const PAY = ["VISA", "bKash", "Nagad", "COD"];

export default function Footer() {
  return (
    <footer className="mt-12 bg-srizoni-navy text-white/85">
      <div className="mx-auto grid max-w-page gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 text-sm font-bold text-white"><T k={c.title} /></h3>
            <ul className="space-y-2 text-[13px]">
              {c.links.map(([label, href]) => (
                <li key={label}><Link href={href} className="text-white/80 hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <h3 className="mb-3 text-sm font-bold text-white"><T k="Download the Srizoni App" /></h3>
          <ul className="mb-3 space-y-1.5 text-[13px]">
            {["Price-drop alerts", "Exclusive offers", "Track orders any time"].map((x) => (
              <li key={x} className="flex items-center gap-2 text-white/80"><span className="h-2 w-2 rounded-full bg-srizoni-mint" />{x}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-black px-3 py-1.5 text-[11px] font-semibold leading-tight text-white"><Play size={16} className="fill-white" /><span>Get it on<br /><b className="text-[13px]">Google Play</b></span></span>
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-black px-3 py-1.5 text-[11px] font-semibold leading-tight text-white"><Apple size={16} className="fill-white" /><span>Download on the<br /><b className="text-[13px]">App Store</b></span></span>
          </div>
          <h3 className="mb-2 mt-5 text-sm font-bold text-white"><T k="Connect with us" /></h3>
          <div className="flex gap-3">
            {[Facebook, Instagram, Youtube, Twitter].map((Icon, i) => (
              <span key={i} className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white"><Icon size={16} /></span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-3 px-4 py-4 text-[12px]">
          <span className="rounded-md bg-white px-2 py-1"><Image src="/logo.webp" alt="Srizoni" width={100} height={32} className="h-7 w-auto" /></span>
          <span className="order-last w-full text-center sm:order-none sm:w-auto">© {new Date().getFullYear()} Srizoni.com. <T k="All rights reserved." /> · <Link href="/terms" className="text-white/80 hover:text-white">Terms of use</Link> · <Link href="/privacy" className="text-white/80 hover:text-white">Privacy policy</Link></span>
          <div className="flex gap-2">
            {PAY.map((p) => (
              <span key={p} className="rounded bg-white px-2.5 py-1 text-[11px] font-bold text-srizoni-navy">{p}</span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
