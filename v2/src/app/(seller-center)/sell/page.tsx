import Link from "next/link";
import { BadgeCheck, BarChart3, Check, ChevronDown, Headset, ImagePlus, Layers, LineChart, Rocket, RotateCcw, Smartphone, Store, Wallet } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { faqLd, pageMeta } from "@/lib/seo";
import SellForm from "@/components/sell/SellForm";
import SellPhoto from "@/components/sell/SellPhoto";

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
  ["Do I need a computer to manage my shop?", "No. The seller dashboard works in the browser on a phone, a tablet or a computer."],
  ["What can I sell?", "Fashion, electronics, home and kitchen items, beauty, sports, kids, pets, office and automotive products. Sell only genuine, legal goods that you can describe honestly."],
  ["Who delivers the products?", "You choose for each parcel: drop it at a Srizoni hub where there is one near you and we send it by courier, or send it with your own courier and add the tracking number in your dashboard. Fresh items marked Dhaka only go through a Dhaka hub."],
];

const SHOWCASE = [
  { photo: "add-products", alt: "A man photographing a handbag with his phone to list it online", title: "List products in minutes", text: "Take a photo on your phone and add it. Large pictures are made smaller for you before they upload.", points: ["Photos, description, price and discount", "Sizes and colours, each with its own stock", "Change a price or hide a product at any time"] },
  { photo: "manage-orders", alt: "A woman checking orders on a laptop beside stacked parcels", title: "Stay on top of every order", text: "Your dashboard shows what needs doing today, so nothing waits longer than it should.", points: ["A to-do list with the orders ready to pack", "The delivery name, address and phone for each order", "Return requests in one place, with room to reply"] },
  { photo: "get-paid", alt: "A shop owner smiling at his phone behind the counter", title: "See what you earn", text: "Delivered orders are paid out after Srizoni's commission, and every payout carries a reference number.", points: ["Payouts by bKash, Nagad or bank transfer", "Daily sales and best-selling products", "Payout history you can check against your statement"] },
] as const;
const SELLERS = [
  { photo: "seller-fashion", alt: "A boutique owner arranging sarees and kurtis", title: "Boutiques & fashion", text: "Sarees, salwar kameez, panjabi, bags and accessories." },
  { photo: "seller-gadget", alt: "A man holding headphones in his electronics shop", title: "Gadgets & electronics", text: "Audio, wearables, chargers and phone accessories." },
  { photo: "seller-home", alt: "A woman with handmade pottery and baskets in her workshop", title: "Home & handmade", text: "Decor, craft, lighting and things you make yourself." },
  { photo: "seller-food", alt: "A shop owner arranging kitchenware on shelves", title: "Kitchen & household", text: "Cookware, dining sets, appliances and storage." },
] as const;
const TOOLS = [
  { icon: Store, title: "Your own shop page", text: "Shoppers can see everything you sell in one place." },
  { icon: ImagePlus, title: "Easy photo upload", text: "Add pictures straight from your phone." },
  { icon: Layers, title: "Sizes and colours", text: "One listing, with stock kept for each choice." },
  { icon: RotateCcw, title: "Clear returns", text: "Read the reason, reply, and ask Srizoni to review." },
  { icon: BarChart3, title: "Sales analytics", text: "See your daily sales and your best sellers." },
  { icon: Smartphone, title: "Works on your phone", text: "Run the shop from wherever you are." },
  { icon: BadgeCheck, title: "Checked sellers", text: "Every shop is reviewed before it goes live." },
  { icon: Wallet, title: "No monthly fee", text: "Commission only when you make a sale." },
];
const JOURNEY = [
  ["Register", "Fill in the form with your name, mobile number and shop details."],
  ["Get approved", "Our team reviews the application, normally within 1–2 working days."],
  ["Add your products", "Upload photos, set prices and stock, and publish."],
  ["Sell and get paid", "Send each parcel through a hub or your own courier, and receive your payout after delivery."],
];
const H2 = "text-center text-[26px] font-extrabold leading-tight text-srizoni-ink md:text-[32px]";
const SUB = "mx-auto mt-3 max-w-2xl text-center text-[15px] leading-7 text-srizoni-muted";

export default function SellPage() {
  return (
    <>
      <JsonLd data={faqLd(FAQ.map(([q, a]) => ({ q, a })))} />
      <section className="seller-hero relative text-white">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 pb-12 pt-10 lg:grid-cols-[1fr_390px] lg:pb-16 lg:pt-14">
          <div className="lg:pt-6">
            <h1 className="max-w-xl text-[36px] font-extrabold leading-[1.1] md:text-[50px]">Open your online shop and sell across Bangladesh</h1>
            <ul className="mt-7 space-y-3.5 text-[16px] font-semibold">
              {POINTS.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-3"><Icon size={19} className="text-srizoni-gold" aria-hidden="true" />{text}</li>)}
            </ul>
            <div className="relative mt-9 hidden aspect-[3/2] max-w-[560px] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/15 lg:block">
              <SellPhoto name="hero-seller" alt="A small business owner packing an order in her home shop" sizes="560px" />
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

      <section aria-labelledby="run" className="px-4 py-16">
        <h2 id="run" className={H2}>Everything you need to run your shop</h2>
        <p className={SUB}>One dashboard for your products, orders, returns and money.</p>
        <div className="mx-auto mt-12 max-w-6xl space-y-12 lg:space-y-20">
          {SHOWCASE.map((f, i) => (
            <article key={f.photo} className="grid items-center gap-6 lg:grid-cols-2 lg:gap-14">
              <div className={`relative aspect-[3/2] overflow-hidden rounded-3xl bg-srizoni-bg shadow-xl ring-1 ring-black/5 ${i % 2 ? "lg:order-2" : ""}`}>
                <SellPhoto name={f.photo} alt={f.alt} sizes="(min-width:1024px) 540px, 100vw" />
              </div>
              <div>
                <h3 className="text-[22px] font-extrabold text-srizoni-ink md:text-[26px]">{f.title}</h3>
                <p className="mt-3 text-[15px] leading-7 text-srizoni-muted">{f.text}</p>
                <ul className="mt-5 space-y-3">
                  {f.points.map((p) => <li key={p} className="flex items-start gap-3 text-[15px] font-semibold text-srizoni-ink"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-srizoni-green/15 text-srizoni-green" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>{p}</li>)}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="why" className="bg-srizoni-orange/[0.04] px-4 py-16">
        <h2 id="why" className={H2}>Why sell on Srizoni?</h2>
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

      <section aria-labelledby="who" className="px-4 py-16">
        <h2 id="who" className={H2}>Who can sell on Srizoni?</h2>
        <p className={SUB}>From a home business to a shop on the high street.</p>
        <ul className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {SELLERS.map((c) => (
            <li key={c.photo} className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-srizoni-ink shadow-lg">
              <SellPhoto name={c.photo} alt={c.alt} sizes="(min-width:1024px) 270px, 50vw" tall />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent p-3 pt-14 text-white md:p-4 md:pt-16">
                <h3 className="text-[15px] font-extrabold leading-tight md:text-[18px]">{c.title}</h3>
                <p className="mt-1 text-[12px] leading-snug text-white/90 md:text-[13px]">{c.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tools" className="bg-srizoni-navy px-4 py-16 text-white">
        <h2 id="tools" className="text-center text-[26px] font-extrabold leading-tight md:text-[32px]">What you get as a seller</h2>
        <ul className="mx-auto mt-10 grid max-w-6xl gap-3 grid-cols-2 md:gap-4 lg:grid-cols-4">
          {TOOLS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl bg-white/[0.07] p-3.5 ring-1 md:p-5 ring-white/15">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-srizoni-orange" aria-hidden="true"><Icon size={21} /></span>
              <h3 className="mt-4 text-[15px] font-extrabold leading-tight md:text-[16px]">{title}</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-white/85 md:text-[13px]">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="bg-srizoni-bg/60 px-4 py-16">
        <h2 id="how" className={H2}>Start selling in four steps</h2>
        <ol className="mx-auto mt-10 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {JOURNEY.map(([title, text], i) => (
            <li key={title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-srizoni-orange text-[18px] font-extrabold text-white" aria-hidden="true">{i + 1}</span>
              <h3 className="mt-4 text-[17px] font-extrabold text-srizoni-ink">{title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-srizoni-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="faq" className="px-4 py-16">
        <h2 id="faq" className={H2}>Frequently asked questions</h2>
        <div className="mx-auto mt-8 max-w-4xl space-y-3">
          {FAQ.map(([q, a], i) => (
            <details key={q} className="group rounded-lg border border-[#e5e7eb] bg-white px-5 py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-srizoni-ink">{i + 1}. {q}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="mt-2.5 text-[14px] leading-relaxed text-srizoni-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="seller-cta px-4 pb-8 pt-14 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2">
          <div className="relative aspect-[3/2] overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/15">
            <SellPhoto name="handover" alt="A seller handing a parcel to a delivery rider" sizes="(min-width:1024px) 540px, 100vw" />
          </div>
          <div className="text-center lg:text-left">
            <h2 className="text-[30px] font-extrabold md:text-[36px]">Ready to start selling?</h2>
            <p className="mt-3 text-[17px]">Start your Srizoni selling journey <span className="text-srizoni-gold">now</span>.</p>
            <a href="#apply" className="mt-6 inline-block rounded-md bg-srizoni-orange px-10 py-3 text-[14px] font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">Open your Srizoni shop</a>
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-6xl text-[11px] text-white/75"><p>¹ Normally, applications are reviewed within 1–2 working days.</p><p>Photos on this page are illustrations.</p></div>
        <p className="mt-6 text-center text-[12px] text-white/75">Questions? <Link href="/contact" className="text-white underline">Contact us</Link></p>
      </section>
    </>
  );
}
