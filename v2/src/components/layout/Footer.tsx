import Image from "next/image";
import Link from "next/link";
import T from "./T";
import { Apple, ArrowUpRight, Facebook, Instagram, Play, Youtube, Twitter } from "lucide-react";
import { getSiteContent } from "@/lib/site-content";

/** Shop footer. Phones get extra space at the bottom because the tab bar (or the product page buy bar) floats over it. */
export default async function Footer() {
  const { footer: COLUMNS } = await getSiteContent();
  return (
    <footer className="mt-12 bg-srizoni-navy pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-white/85 md:pb-0">
      <div className="mx-auto max-w-page px-4 pt-10">
        <Link href="/" aria-label="Srizoni home" className="inline-block rounded-lg bg-white px-3 py-2"><Image src="/images/logo-480.webp" alt="Srizoni" width={138} height={44} className="h-10 w-auto" /></Link>
      </div>
      <div className="mx-auto grid max-w-page gap-8 px-4 pb-10 pt-6 sm:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((c) => (
          <div key={c.title}>
            <h3 className="mb-3 text-sm font-bold text-white">{c.title}</h3>
            <ul className="space-y-2 text-[13px]">
              {c.links.map((l) => (
                <li key={l.label + l.href}>{l.href.startsWith("https://") ? <a href={l.href} rel="noopener noreferrer" className="text-white/80 hover:text-white">{l.label}</a> : <Link href={l.href} className="text-white/80 hover:text-white">{l.label}</Link>}</li>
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
      <div className="mx-auto max-w-page px-4 pb-8">
        {/* Artwork supplied by the owner. The narrow version holds the same logos in rows of seven so they stay readable. */}
        <div className="flex justify-center rounded-xl bg-white p-3 md:p-4">
          <picture>
            <source media="(min-width: 1024px)" srcSet="/images/footer/pay-with-sslcommerz.webp" width={1600} height={166} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/footer/pay-with-sslcommerz-compact.webp" width={532} height={460} loading="lazy" className="h-auto max-w-full" alt="Pay with Visa, Mastercard, American Express, bKash, Nagad, Rocket and other cards, wallets and banks. Verified by SSLCommerz." />
          </picture>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto grid max-w-page justify-items-center gap-4 px-4 py-4 text-[13px] md:grid-cols-[80px_minmax(0,1fr)_auto] md:items-center lg:grid-cols-[1fr_auto_1fr]">
          {/* The spin-wheel button floats at the bottom left, so the text stays clear of that corner. */}
          <p className="px-16 text-center md:col-start-2 md:px-0">© {new Date().getFullYear()} Srizoni.com. <T k="All rights reserved." /> · <Link href="/terms" className="text-white/80 underline underline-offset-2 hover:text-white">Terms of use</Link> · <Link href="/privacy" className="text-white/80 underline underline-offset-2 hover:text-white">Privacy policy</Link></p>
          <a href="https://abrarit.com" target="_blank" rel="noopener" aria-label="Design by AbrarIT (opens in a new tab)" className="group inline-flex min-h-12 items-center gap-3 rounded-xl md:col-start-3 md:justify-self-end border border-white/20 bg-white/5 px-4 text-white/85 transition-colors hover:border-srizoni-orange-bright hover:bg-white/10 hover:text-white">
            <span>Design by</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/footer/abrarit-light.webp" alt="" width={360} height={91} loading="lazy" className="h-8 w-auto" />
            <ArrowUpRight size={15} aria-hidden="true" className="opacity-70 transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
