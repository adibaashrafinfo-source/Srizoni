import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { ChevronDown, Headset, LineChart, Rocket, Wallet } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { faqLd, pageMeta } from "@/lib/seo";
import SellForm from "@/components/sell/SellForm";
import { getProductImage } from "@/lib/productImage";

export const metadata = pageMeta({ title: "Sell on Srizoni: open your online shop in Bangladesh", description: "Open a free shop on Srizoni and sell across Bangladesh. No monthly fee: you pay a commission only on completed sales. Paid by bKash, Nagad or bank.", path: "/sell" });

const POINTS = [
  { icon: LineChart, text: "Trending Platform" },
  { icon: Rocket, text: "Fast First Sale" },
  { icon: Wallet, text: "Cost-efficient from the Start" },
  { icon: Headset, text: "Personalized Seller Support" },
];
const STEPS = [["1", "Minute", "Create your account"], ["10", "Minutes", "Complete your application"], ["1–2", "Days", "Receive application results¹"]];
const WHY = [
  { icon: LineChart, lead: "Trending", rest: "Platform", text: "Srizoni brings shoppers from across Bangladesh to one marketplace, so your products are easy to find." },
  { icon: Rocket, lead: "Fast", rest: "First Sale", text: "Lightning Deals, search and category pages put new shops in front of shoppers from the very first day." },
  { icon: Wallet, lead: "Cost-efficient", rest: "from the Start", text: "No setup fee and no monthly fee. Srizoni takes a commission only when you make a sale." },
  { icon: Headset, lead: "Personalized", rest: "Seller Support", text: "Our team reviews your shop, answers your questions and helps you with listings, orders and payouts every step of the way." },
];
const FAQ = [
  ["How do I become a Srizoni seller?", "Create your account in the form above, then add your shop details. Our team reviews the application and, once it is approved, you can sign in to your seller dashboard and add products."],
  ["What do I need to apply?", "Your name, email, mobile number, shop name, business category and address. If our team needs anything else while reviewing, they will contact you."],
  ["Are there any fees to register as a seller?", "No. Opening a shop is free and there is no monthly fee. Srizoni only takes a commission on each completed sale."],
  ["When and how do I get paid?", "Delivered orders are paid out in regular batches by bKash, Nagad or bank transfer. Every payout has a reference number you can match to your statement."],
  ["Who delivers the products?", "You ship each order to the customer. Their delivery address and phone number appear in your seller dashboard."],
];

export default function SellPage() {
  return (
    <>
      <JsonLd data={faqLd(FAQ.map(([q, a]) => ({ q, a })))} />
      <section className="seller-hero relative text-white">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 pb-12 pt-10 lg:grid-cols-[1fr_390px] lg:pb-16 lg:pt-14">
          <div className="lg:pt-6">
            <h1 className="max-w-xl text-[38px] font-extrabold leading-[1.08] md:text-[52px]">Start Selling to Millions of Buyers on Srizoni</h1>
            <ul className="mt-7 space-y-3.5 text-[16px] font-semibold">
              {POINTS.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-3"><Icon size={19} className="text-srizoni-gold" aria-hidden="true" />{text}</li>)}
            </ul>
            <div className="mt-10 hidden gap-4 lg:flex" aria-hidden="true">
              {[["wireless-bluetooth-earbuds-tws-with-charging-case", "-rotate-6"], ["bluetooth-party-speaker-20w-rgb-lights", "translate-y-4"], ["power-bank-20000mah-fast-charging-dual-usb", "rotate-6"]].map(([f, c]) => (
                <div key={f} className={`relative h-36 w-36 overflow-hidden rounded-2xl bg-white shadow-xl ring-4 ring-white/20 ${c}`}><ProductImage src={getProductImage(f)} alt="" sizes="144px" className="object-cover" /></div>
              ))}
            </div>
          </div>
          <SellForm />
        </div>
        <div className="border-t border-white/10 bg-black/40">
          <dl className="mx-auto grid max-w-4xl grid-cols-1 divide-white/15 px-4 py-5 sm:grid-cols-3 sm:divide-x">
            {STEPS.map(([n, unit, label]) => (
              <div key={label} className="flex items-center justify-center gap-3 px-4 py-2"><dt className="whitespace-nowrap text-[44px] font-extrabold leading-none">{n}</dt><dd className="text-[15px] leading-tight"><b className="block text-[17px]">{unit}</b>{label}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="why" className="bg-srizoni-orange/[0.04] px-4 py-14">
        <h2 id="why" className="text-center text-[28px] font-extrabold text-srizoni-ink">Why Sell on Srizoni?</h2>
        <div className="mx-auto mt-10 grid max-w-5xl gap-x-8 gap-y-6 md:grid-cols-2">
          {WHY.map(({ icon: Icon, lead, rest, text }) => (
            <article key={lead} className="relative rounded-2xl border border-[#f1e6dd] bg-white p-6 pl-14 shadow-sm md:ml-4">
              <span className="absolute -left-4 top-1/2 grid h-[52px] w-[52px] -translate-y-1/2 place-items-center rounded-xl bg-srizoni-orange text-white shadow-md" aria-hidden="true"><Icon size={24} /></span>
              <h3 className="text-[20px] font-extrabold text-srizoni-ink"><span className="text-srizoni-orange">{lead}</span> {rest}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-srizoni-ink/80">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="faq" className="px-4 py-14">
        <h2 id="faq" className="text-center text-[28px] font-extrabold text-srizoni-ink">FAQ</h2>
        <div className="mx-auto mt-8 max-w-4xl space-y-3">
          {FAQ.map(([q, a], i) => (
            <details key={q} className="group rounded-lg border border-[#e5e7eb] bg-white px-5 py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-srizoni-ink">{i + 1}. {q}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="mt-2.5 text-[14px] leading-relaxed text-srizoni-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="seller-cta px-4 pb-8 pt-16 text-center text-white">
        <h2 className="text-[30px] font-extrabold">Ready to start selling?</h2>
        <p className="mt-2 text-[17px]">Start your Srizoni selling journey <span className="text-srizoni-gold">now</span>.</p>
        <a href="#apply" className="mt-6 inline-block rounded-md bg-srizoni-orange px-10 py-3 text-[14px] font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">Open your Srizoni shop</a>
        <div className="mx-auto mt-16 max-w-4xl text-left text-[11px] text-white/75"><p>¹ Normally, applications are reviewed within 1–2 working days.</p></div>
        <p className="mt-6 text-[12px] text-white/75">Questions? <Link href="/contact" className="text-white underline">Contact us</Link></p>
      </section>
    </>
  );
}
