import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, BadgeCheck, Boxes, ChevronDown, ClipboardCheck, Megaphone, Percent, Quote, ShieldCheck, Store, Truck, Wallet } from "lucide-react";
import SellForm from "@/components/sell/SellForm";

export const metadata: Metadata = { title: "Sell on Srizoni", description: "Open your shop on Srizoni and reach customers across Bangladesh." };

const STATS = [["Free", "To open a shop"], ["64", "Districts you can ship to"], ["Per sale", "Commission only"], ["Batched", "Payouts with reference no."]];
const BENEFITS = [
  { icon: Store, title: "Your own shop page", text: "Products, reviews and ratings in one branded place." },
  { icon: Percent, title: "Low commission", text: "Transparent per-sale commission. No monthly fee, no setup fee." },
  { icon: Wallet, title: "Reliable payouts", text: "Earnings are paid out in regular batches with a reference number for every payout." },
  { icon: Truck, title: "Easy fulfilment", text: "Orders land in your dashboard with the customer's delivery details." },
];
const STEPS = [
  { icon: ClipboardCheck, title: "Apply", text: "Fill in the short form below with your shop details." },
  { icon: BadgeCheck, title: "Get approved", text: "Our team reviews your shop, usually within 1–2 working days." },
  { icon: Boxes, title: "List products", text: "Add photos, prices, variants and stock from your seller dashboard." },
  { icon: Wallet, title: "Sell & get paid", text: "Ship orders, track earnings and receive your payouts." },
];
const TOOLS = [
  { icon: BarChart3, title: "Sales analytics", text: "See revenue, orders and top products at a glance." },
  { icon: Megaphone, title: "Promotions", text: "Take part in Lightning Deals and storewide offers." },
  { icon: ShieldCheck, title: "Verified payments", text: "bKash and Nagad payments are checked before you ship." },
];
const FAQ = [
  ["How much does it cost to start selling?", "Nothing upfront. Srizoni only takes a commission on each completed sale."],
  ["How long does approval take?", "Most applications are reviewed within 1–2 working days. You can sign in as a seller once approved."],
  ["When do I get paid?", "Delivered orders are paid out in regular batches. Every payout comes with a reference number you can match to your bKash, Nagad or bank statement."],
  ["Who delivers the products?", "You ship the orders to the customer. The delivery address and phone number appear in your seller dashboard."],
  ["Can I sell with a personal account?", "Yes. You can apply with your existing Srizoni account or create a new one while applying."],
];

export default function SellPage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-srizoni-navy to-srizoni-blue px-6 py-12 text-center text-white md:px-12">
        <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight md:text-5xl">Sell on Srizoni and reach customers across Bangladesh</h1>
        <p className="mx-auto mt-3 max-w-xl text-white/85">Open your shop in minutes. We handle the storefront, you focus on your products.</p>
        <Link href="#apply" className="mt-6 inline-block rounded-full bg-srizoni-orange px-8 py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark">Start selling</Link>
        <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-4 md:grid-cols-4">
          {STATS.map(([v, l]) => (
            <div key={l} className="rounded-xl bg-white/10 px-3 py-4"><dt className="text-2xl font-extrabold text-srizoni-orange">{v}</dt><dd className="mt-1 text-xs text-white/80">{l}</dd></div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="why">
        <h2 id="why" className="mb-4 text-center text-2xl font-extrabold text-srizoni-navy">Why sell on Srizoni</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-5 shadow-sm"><span className="grid h-11 w-11 place-items-center rounded-full bg-srizoni-orange/10 text-srizoni-orange"><Icon size={22} /></span><h3 className="mt-3 font-bold text-srizoni-navy">{title}</h3><p className="mt-1 text-[13px] text-srizoni-muted">{text}</p></div>
          ))}
        </div>
      </section>

      <section aria-labelledby="how" className="rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <h2 id="how" className="mb-6 text-center text-2xl font-extrabold text-srizoni-navy">How it works</h2>
        <ol className="grid gap-6 md:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="text-center"><span className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-srizoni-navy text-white"><Icon size={24} /><span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-srizoni-orange text-xs font-bold">{i + 1}</span></span><h3 className="mt-3 font-bold text-srizoni-navy">{title}</h3><p className="mt-1 text-[13px] text-srizoni-muted">{text}</p></li>
          ))}
        </ol>
      </section>

      <section aria-label="Our promise" className="mx-auto max-w-3xl rounded-2xl bg-srizoni-navy p-8 text-white">
        <Quote className="text-srizoni-orange" />
        <p className="mt-3 text-lg font-medium leading-relaxed">You keep control of your prices and stock. We show you every order, every commission and every payout, so you always know where your money is.</p>
        <p className="mt-4 text-sm text-white/70">— The Srizoni seller promise</p>
      </section>

      <section aria-labelledby="tools">
        <h2 id="tools" className="mb-4 text-center text-2xl font-extrabold text-srizoni-navy">Tools to grow your shop</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {TOOLS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-3 rounded-2xl bg-white p-5 shadow-sm"><Icon className="mt-0.5 shrink-0 text-srizoni-green" /><div><h3 className="font-bold text-srizoni-navy">{title}</h3><p className="mt-1 text-[13px] text-srizoni-muted">{text}</p></div></div>
          ))}
        </div>
      </section>

      <section aria-labelledby="faq" className="mx-auto max-w-3xl">
        <h2 id="faq" className="mb-4 text-center text-2xl font-extrabold text-srizoni-navy">Frequently asked questions</h2>
        <div className="space-y-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-xl bg-white px-5 py-3 shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-srizoni-navy">{q}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
              <p className="mt-2 text-[13px] text-srizoni-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-gradient-to-r from-srizoni-orange to-srizoni-pink px-6 py-8 text-center text-white">
        <h2 className="text-2xl font-extrabold">Ready to open your shop?</h2>
        <Link href="#apply" className="mt-4 inline-block rounded-full bg-white px-8 py-3 text-sm font-bold text-srizoni-navy hover:bg-srizoni-bg">Apply now</Link>
      </section>

      <SellForm />
    </div>
  );
}
