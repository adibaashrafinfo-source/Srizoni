import Image from "next/image";
import Link from "next/link";
import T from "./T";
import { Facebook, Instagram, Youtube, Twitter } from "lucide-react";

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
          <div className="flex flex-col gap-2">
            <span className="w-fit rounded-lg border border-white/30 bg-black px-4 py-2 text-[12px] font-semibold text-white">Get it on Google Play</span>
            <span className="w-fit rounded-lg border border-white/30 bg-black px-4 py-2 text-[12px] font-semibold text-white">Download on the App Store</span>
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
          <div className="flex items-center gap-3">
            <span className="rounded-md bg-white px-2 py-1"><Image src="/logo.webp" alt="Srizoni" width={100} height={32} className="h-7 w-auto" /></span>
            <span>© {new Date().getFullYear()} Srizoni.com. <T k="All rights reserved." /></span>
          </div>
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
