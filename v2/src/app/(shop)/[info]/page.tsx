import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { notFound } from "next/navigation";
import StaticPage from "@/components/static/StaticPage";
import ContactLine from "@/components/static/ContactLine";
import { FREE_SHIPPING_OVER, SHIPPING_FEE } from "@/lib/pricing";
import JsonLd from "@/components/seo/JsonLd";
import { HELP_ARTICLES } from "@/lib/help";
import { faqLd, pageMeta } from "@/lib/seo";
import { REASONS, RETURN_WINDOW_DAYS } from "@/lib/returns";

// Pages behind the footer links (terms, privacy and contact have their own folders). The text describes what the site
// does today; fees and return days come from the code, so they cannot drift. The owner should review the policies.
const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;

function Cta({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="inline-flex min-h-11 items-center rounded-full bg-srizoni-orange px-6 text-[14px] font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">{children}</Link>;
}
const Actions = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">{children}</div>;
const contact = (subject: string) => `/contact?subject=${encodeURIComponent(subject)}`;

/** `description` is the search-result text, where the intro alone says too little. */
const PAGES: Record<string, { title: string; intro: string; description?: string; body: React.ReactNode }> = {
  about: {
    title: "About Srizoni",
    intro: "Srizoni is a Bangladeshi online marketplace: many independent sellers, one cart and one checkout.",
    body: <>
      <h2>What we do</h2>
      <p>Shops from across Bangladesh list their products on Srizoni.com. You can compare them in one place, put items from several shops in the same cart and pay once. Each seller packs its own items, and you follow the whole order from your account.</p>
      <h2>What you can count on</h2>
      <ul>
        <li><b>Checked sellers.</b> Every shop applies first and can sell only after our team approves it. We can suspend a shop that breaks the rules.</li>
        <li><b>Payment you know.</b> Cash on delivery, bKash or Nagad. See <Link href="/payments">Payment methods</Link>.</li>
        <li><b>{RETURN_WINDOW_DAYS}-day returns.</b> If something is wrong, ask for a refund or a replacement. If the seller says no, Srizoni can review the case. See the <Link href="/returns">Return &amp; refund policy</Link>.</li>
        <li><b>Tracking.</b> Every step of your order is shown on its page.</li>
      </ul>
      <h2>For sellers</h2>
      <p>If you make or sell something, you can open a shop on Srizoni. You get your own dashboard for products, orders, returns and payouts, and pay a commission only on what you sell.</p>
      <Actions><Cta href="/search">Start shopping</Cta><Link href="/sell">Sell on Srizoni</Link></Actions>
    </>,
  },
  careers: {
    title: "Careers",
    intro: "We have no open positions at the moment.",
    description: "Srizoni has no open jobs right now. How to introduce yourself for a future position, and how to spot fake job offers made in our name.",
    body: <>
      <p>New jobs will be listed on this page, so please check back.</p>
      <h2>Want to introduce yourself?</h2>
      <p>Send us a message with the kind of work you do, a few lines about your experience and a link to your CV or portfolio. We will keep it in mind when a suitable position opens.</p>
      <h2>Stay safe from fake job offers</h2>
      <p>Srizoni never asks for money, a bKash or Nagad PIN, or a one-time code as part of a job application. If someone does so in our name, please <Link href="/report-problem">tell us</Link>.</p>
      <Actions><Cta href={contact("Job enquiry")}>Send a job enquiry</Cta><Link href="/sell">Or open your own shop</Link></Actions>
    </>,
  },
  returns: {
    title: "Return & refund policy",
    intro: `You can ask for a return within ${RETURN_WINDOW_DAYS} days of delivery.`,
    description: `Return an item within ${RETURN_WINDOW_DAYS} days of delivery on Srizoni: which items qualify, how to start, who reviews it and how refunds are paid by bKash, Nagad or bank.`,
    body: <>
      <h2>When you can return an item</h2>
      <ul>{REASONS.filter((r) => r.key !== "other").map((r) => <li key={r.key}><b>{r.label}.</b> {r.hint}.</li>)}</ul>
      <h2>How it works</h2>
      <ol>
        <li>Open <Link href="/account/orders?tab=delivered">Your orders</Link>, choose the delivered order and press <b>Return item</b> next to the product.</li>
        <li>Pick the reason, say whether you want a refund or a replacement, and describe the problem.</li>
        <li>The seller reviews your request. It may ask for the item back, or refund you without a return.</li>
        <li>If you need to send it back, pack it with everything that came with it, write the return number on the parcel, and add the courier name and tracking number to your return.</li>
        <li>When the seller confirms that the item arrived, Srizoni sends your refund.</li>
      </ol>
      <h2>If the seller declines</h2>
      <p>Open the return and ask Srizoni to review it. Our team looks at both sides and decides.</p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back by bKash, Nagad or bank transfer, usually within 2 working days of the seller confirming the item. For a cash on delivery order, we send it to the number you give us. The payment reference is shown on your return.</p>
      <h2>Cancelling before it ships</h2>
      <p>You can cancel an order yourself from its page until we start packing it. If you already paid, we refund you.</p>
      <Actions><Cta href="/account/returns">Go to my returns</Cta><Link href="/contact">Ask a question</Link></Actions>
    </>,
  },
  shipping: {
    title: "Shipping info",
    intro: `Delivery is free on orders of ${taka(FREE_SHIPPING_OVER)} or more, and ${taka(SHIPPING_FEE)} on smaller orders.`,
    body: <>
      <h2>How long it takes</h2>
      <ul><li><b>Inside Dhaka:</b> usually 2–3 days.</li><li><b>Outside Dhaka:</b> usually 3–5 days.</li></ul>
      <p>These are estimates. Weather, holidays and very remote addresses can add time. Once your parcel is with the courier, the expected date appears on your order.</p>
      <h2>What it costs</h2>
      <p>The delivery fee is a flat {taka(SHIPPING_FEE)} per order, however many shops you buy from, and nothing when your items come to {taka(FREE_SHIPPING_OVER)} or more. Some promo codes also give free delivery. You always see the fee before you confirm.</p>
      <h2>Items from several shops</h2>
      <p>Each seller packs its own items, so one order can arrive in more than one parcel and on different days. A seller either sends the parcel with a courier or brings it to a Srizoni hub, and your order page shows each parcel.</p>
      <h2>Fresh food</h2>
      <p>Items marked “Dhaka city only”, such as eggs, fish or chicken, can be delivered only to addresses inside Dhaka city.</p>
      <h2>Getting your parcel</h2>
      <ul>
        <li>Check your phone number and address carefully at checkout: the courier calls that number.</li>
        <li>For cash on delivery, please keep the amount ready.</li>
        <li>If the parcel looks damaged, take photos before you open it and <Link href="/returns">ask for a return</Link>.</li>
      </ul>
      <Actions><Cta href="/track-order">Track your order</Cta><Link href="/contact">Ask about a delivery</Link></Actions>
    </>,
  },
  "price-adjustment": {
    title: "Price adjustment",
    intro: "If the price of something you bought drops within 30 days, tell us and we will look at refunding the difference.",
    body: <>
      <h2>How to ask</h2>
      <ol>
        <li>Find your order number in <Link href="/account/orders">Your orders</Link>.</li>
        <li>Open the product and copy its link, so we can see the new price.</li>
        <li>Send us both with the Contact form, within 30 days of your purchase.</li>
      </ol>
      <h2>What we compare</h2>
      <p>The same product, in the same colour or size, from the same shop on Srizoni. We compare the price you paid for the item with its price on the day you ask.</p>
      <h2>How you get it</h2>
      <p>Once we have checked it, we send the difference by bKash, Nagad or bank transfer.</p>
      <Actions><Cta href={contact("Price adjustment")}>Ask for a price adjustment</Cta><Link href="/support">Support center</Link></Actions>
    </>,
  },
  "report-problem": {
    title: "Report a problem",
    intro: "Something wrong with an order, a seller, a product or the website? Tell us and we will look into it.",
    body: <>
      <h2>A problem with your order</h2>
      <ul>
        <li><b>Damaged, faulty or wrong item:</b> open the order and choose <b>Return item</b> within {RETURN_WINDOW_DAYS} days of delivery. That is the fastest way. See the <Link href="/returns">Return &amp; refund policy</Link>.</li>
        <li><b>Marked delivered but not received:</b> check with neighbours or the security desk, then call the courier with your tracking number. Still missing? Contact us.</li>
        <li><b>Payment not showing:</b> send us the transaction ID and the number you paid from.</li>
      </ul>
      <h2>A seller or a product</h2>
      <p>Report fake products, misleading listings or a seller who asks you to pay outside Srizoni. We review reports and can remove a listing or suspend a shop.</p>
      <h2>A suspicious message</h2>
      <p>Srizoni will never ask for your password, a bKash or Nagad PIN, or a one-time code. If someone does, do not reply; send us the details. More in the <Link href="/safety">Safety center</Link>.</p>
      <h2>What to include</h2>
      <ul><li>Your order number or the product link.</li><li>What happened, and when.</li><li>What you would like us to do.</li></ul>
      <Actions><Cta href={contact("Report a problem")}>Report it now</Cta><Link href="/support">Support center</Link></Actions>
    </>,
  },
  support: {
    title: "Support center",
    intro: "Quick answers to the most common questions. If yours is not here, write to us.",
    description: "Srizoni help: orders, delivery time and fees, bKash and Nagad payments, returns, refunds and account safety, answered in plain words.",
    body: <>
      <h2>Orders</h2>
      <ul>
        <li><b>Where is my order?</b> See <Link href="/track-order">Track your order</Link>.</li>
        <li><b>Can I cancel?</b> Yes, from the order page, until we start packing it.</li>
        <li><b>Only part of my order came.</b> Items from different shops can arrive in separate parcels.</li>
      </ul>
      <h2>Payment</h2>
      <ul>
        <li><b>How can I pay?</b> See <Link href="/payments">Payment methods</Link>.</li>
        <li><b>I typed the wrong transaction ID.</b> You can correct it on the order page while the payment is still being checked.</li>
      </ul>
      <h2>Returns and refunds</h2>
      <ul>
        <li><b>How do I return something?</b> See the <Link href="/returns">Return &amp; refund policy</Link>.</li>
        <li><b>Where is my refund?</b> Open <Link href="/account/returns">your returns</Link>: the status shows each step.</li>
      </ul>
      <h2>Your account</h2>
      <ul>
        <li><b>Forgot your password?</b> <Link href="/forgot-password">Reset it by email</Link>.</li>
        <li><b>Want to leave?</b> You can <Link href="/delete-account">delete your account</Link> yourself.</li>
      </ul>
      <h2>Common questions</h2>
      {HELP_ARTICLES.map((a) => (
        <details key={a.slug} className="group border-b border-[#eee] py-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-1 font-semibold text-srizoni-ink">{a.title}<ChevronDown size={16} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
          <div className="space-y-2 pb-3">
            {a.steps ? <ol>{a.steps.map((s) => <li key={s}>{s}</li>)}</ol> : null}
            {a.body.map((b) => <p key={b}>{b}</p>)}
          </div>
        </details>
      ))}
      <JsonLd data={faqLd(HELP_ARTICLES.map((a) => ({ q: a.title, a: [...(a.steps ?? []), ...a.body].join(" ") })))} />
      <h2>Talk to us</h2>
      <p><ContactLine />. If you are signed in, the full <Link href="/account/support">help centre</Link> has more articles and your past requests.</p>
      <Actions><Cta href="/contact">Contact us</Cta><Link href="/report-problem">Report a problem</Link></Actions>
    </>,
  },
  "track-order": {
    title: "Track your order",
    intro: "Sign in, open the order, and its page shows where it is right now.",
    description: "How to track a Srizoni order: find the courier name, tracking number and expected delivery date, and what each step from Placed to Delivered means.",
    body: <>
      <h2>How to track</h2>
      <ol>
        <li>Open <Link href="/account/orders">Your orders</Link>. You will be asked to sign in if you have not already.</li>
        <li>Choose the order you want to follow.</li>
        <li>The tracking card shows each step. When the parcel is with a courier you also see the courier name, the tracking number and the expected delivery date.</li>
      </ol>
      <h2>What each step means</h2>
      <ul>
        <li><b>Placed:</b> we have your order. bKash and Nagad payments are being checked.</li>
        <li><b>Confirmed:</b> your order is accepted.</li>
        <li><b>Packing:</b> the seller is getting your items ready.</li>
        <li><b>On the way:</b> the courier has your parcel.</li>
        <li><b>Delivered:</b> it has arrived. You now have {RETURN_WINDOW_DAYS} days to ask for a return.</li>
      </ul>
      <h2>Cannot find your order?</h2>
      <p>Orders are kept in the account you were signed in with when you bought. If you have more than one account, try the other. Otherwise <Link href={contact("I cannot find my order")}>contact us</Link> with your order number.</p>
      <Actions><Cta href="/account/orders">Open my orders</Cta><Link href="/shipping">Shipping info</Link></Actions>
    </>,
  },
  payments: {
    title: "Payment methods",
    intro: "Checkout always shows the methods you can use for your order.",
    description: "How to pay on Srizoni: cash on delivery, bKash or Nagad, how your transaction ID is checked, and how to pay safely.",
    body: <>
      <h2>Cash on delivery</h2>
      <p>Pay the courier in cash when your parcel arrives.</p>
      <h2>bKash and Nagad</h2>
      <ol>
        <li>Choose bKash or Nagad at checkout and send the total to the number shown.</li>
        <li>Enter the number you paid from and the transaction ID (TrxID).</li>
        <li>Our team matches it with our wallet statement and marks your order paid.</li>
      </ol>
      <p>People do this check, so it can take a little while. We hold your items in the meantime, and you can correct a typing mistake from the order page.</p>
      <h2>Cards and other wallets</h2>
      <p>Card, internet banking and other mobile wallet payments through SSLCommerz are being set up. They will appear at checkout as soon as they are ready.</p>
      <h2>Pay safely</h2>
      <ul>
        <li>Pay only at checkout on srizoni.com. Never send money to a seller directly.</li>
        <li>Never share your PIN, password or a one-time code, even with someone who says they work for Srizoni.</li>
      </ul>
      <Actions><Cta href={contact("Payment question")}>Ask about a payment</Cta><Link href="/returns">Refunds</Link></Actions>
    </>,
  },
  safety: {
    title: "Safety center",
    intro: "How to keep your account and your money safe.",
    description: "Stay safe on Srizoni: we never ask for your password, a bKash or Nagad PIN, or a one-time code. How to spot and report a suspicious message.",
    body: <>
      <p>Srizoni will never ask for your password, a bKash or Nagad PIN, or a one-time code by SMS, phone or chat.</p>
      <p>Be careful with messages that rush you or link to a website that is not srizoni.com. If you are unsure, sign in to your account directly and check Your orders.</p>
      <p>Seen something suspicious? Tell us with the Contact form and include the order number or the product link.</p>
      <Actions><Cta href={contact("Suspicious message")}>Report something suspicious</Cta></Actions>
    </>,
  },
  "purchase-protection": {
    title: "Srizoni purchase protection",
    intro: "What happens if an order goes wrong.",
    description: "How Srizoni protects your order: returns for damaged or wrong items, checked bKash and Nagad payments, and what happens if a seller says no.",
    body: <>
      <p>If an item is damaged, wrong or not as described, you can return it within {RETURN_WINDOW_DAYS} days of delivery. The seller reviews your request and Srizoni steps in if you disagree. See the <Link href="/returns">Return &amp; refund policy</Link>.</p>
      <p>Wallet payments (bKash, Nagad) are checked by our team before your order ships, and refunds are sent back to you once the return is accepted.</p>
      <p>If the price drops within 30 days of your purchase, you can ask for a <Link href="/price-adjustment">price adjustment</Link>.</p>
    </>,
  },
};
const find = (k: string) => (Object.prototype.hasOwnProperty.call(PAGES, k) ? PAGES[k] : undefined);

export function generateMetadata({ params }: { params: { info: string } }) {
  const p = find(params.info);
  return p ? pageMeta({ title: p.title, description: p.description ?? p.intro, path: `/${params.info}` }) : { title: "Not found" };
}

export default function InfoPage({ params }: { params: { info: string } }) {
  const page = find(params.info);
  if (!page) notFound();
  return <StaticPage title={page.title} intro={page.intro}>{page.body}</StaticPage>;
}
