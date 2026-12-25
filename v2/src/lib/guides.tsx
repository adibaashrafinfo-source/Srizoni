import Link from "next/link";
import { RETURN_WINDOW_DAYS } from "@/lib/returns";

/**
 * Buying guides (/guides). Written for people: only facts that can be checked, with the source linked where it matters,
 * and no claims about particular products or shops. Change `updated` when the text changes.
 */
export type Guide = { slug: string; title: string; description: string; intro: string; published: string; updated: string; body: React.ReactNode };

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>;
const Table = ({ head, rows, label }: { head: string[]; rows: string[][]; label: string }) => (
  <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
    <table className={`w-full border-collapse text-left text-[14px] ${head.length > 2 ? "min-w-[420px]" : ""}`}>
      <thead><tr>{head.map((h) => <th key={h} scope="col" className="border-b-2 border-[#ddd] py-2 pr-4 font-bold">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i === 0 ? <th key={i} scope="row" className="border-b border-[#eee] py-2 pr-4 font-semibold">{c}</th> : <td key={i} className="border-b border-[#eee] py-2 pr-4">{c}</td>))}</tr>)}</tbody>
    </table>
  </div>
);

const DATE = "2026-12-25";

export const GUIDES: Guide[] = [
  {
    slug: "safe-online-shopping-bangladesh",
    title: "How to shop online safely in Bangladesh",
    description: "Checks to make before you pay, how to use bKash, Nagad and cash on delivery safely, and where to complain in Bangladesh if a seller lets you down.",
    intro: "Most trouble can be avoided before you pay: check the shop, pay only at checkout, and look at the parcel as soon as it arrives.",
    published: DATE, updated: DATE,
    body: <>
      <h2>Before you order</h2>
      <ul>
        <li><b>Read the low ratings first.</b> A few bad reviews are normal. The same complaint again and again is a warning.</li>
        <li><b>Compare the price.</b> If one shop is far cheaper than every other, ask yourself why. It may be a copy, used, or not in stock at all.</li>
        <li><b>Read the whole description.</b> Check the size, colour, model number and what is in the box, not only the photo.</li>
        <li><b>Find the return rules.</b> Know how many days you have and what is covered before you need it. On Srizoni it is {RETURN_WINDOW_DAYS} days: see the <Link href="/returns">Return &amp; refund policy</Link>.</li>
      </ul>
      <h2>Paying safely</h2>
      <ul>
        <li><b>Cash on delivery</b> suits a first order from a shop you do not know, because you pay when the parcel arrives.</li>
        <li><b>bKash or Nagad:</b> send money only to the number shown at checkout, never to one sent to you in a chat. Keep the transaction ID (TrxID); it is your proof of payment.</li>
        <li><b>Never share your PIN or a one-time code.</b> No shop, courier or payment company needs them. Anyone who asks is trying to take your money.</li>
        <li><b>Check the address bar.</b> Type the shop&apos;s address yourself instead of opening a link from a message.</li>
      </ul>
      <h2>When the parcel arrives</h2>
      <ol>
        <li>Check that the name and order number on the label are yours.</li>
        <li>Look for torn or re-taped packing and take a photo before you open it.</li>
        <li>Film or photograph the unboxing of anything expensive. It settles most arguments about missing or broken parts.</li>
        <li>Try the item the same day, and keep the box and the receipt until the return period is over.</li>
      </ol>
      <h2>If something goes wrong</h2>
      <ol>
        <li>Write to the seller first, with the order number and your photos. Keep it in writing.</li>
        <li>If the seller does not help, ask the marketplace to step in. On Srizoni, use <Link href="/report-problem">Report a problem</Link>.</li>
        <li>You can also complain to the Directorate of National Consumer Rights Protection. Its consumer hotline is <b>16121</b>. Do it soon: complaints are normally accepted within 30 days of the problem.</li>
      </ol>
      <p className="text-[14px] text-srizoni-muted">Sources: <Out href="https://unb.com.bd/category/lifestyle/bangladesh-national-consumer-rights-act-how-to-complain-against-faulty-goods-services/94356">UNB on complaining under the National Consumer Rights Act</Out> and <Out href="https://www.thedailystar.net/law-our-rights/filing-complaint-consumers-1375501">The Daily Star on filing a consumer complaint</Out>.</p>
    </>,
  },
  {
    slug: "how-to-choose-a-power-bank",
    title: "How to choose a power bank",
    description: "How many mAh you really need, how many phone charges to expect, which ports matter, and the size limit for taking a power bank on a plane.",
    intro: "For one phone and a day out, 10,000 mAh is enough. Take 20,000 mAh for travel, load-shedding or two phones.",
    published: DATE, updated: DATE,
    body: <>
      <h2>How many mAh do you need?</h2>
      <p>You never get the full number printed on the box. Some energy is lost as heat while the voltage is changed for your phone, so count on roughly two thirds of it. The table uses that estimate and a phone with a 5,000 mAh battery.</p>
      <Table label="Power bank size, energy and phone charges" head={["Printed size", "Energy", "Full phone charges", "Good for"]} rows={[["10,000 mAh", "37 Wh", "About 1.3", "Daily use, fits a pocket"], ["20,000 mAh", "74 Wh", "About 2.6", "Travel, load-shedding, two phones"], ["30,000 mAh", "111 Wh", "About 4", "Home backup; needs airline approval to fly"]]} />
      <h2>Ports and charging speed</h2>
      <ul>
        <li><b>USB-C that works both ways</b> charges the power bank and your phone with one cable.</li>
        <li><b>Match the watts to your phone.</b> A 20 W power bank charges a 45 W phone, only more slowly. Look for USB Power Delivery (PD).</li>
        <li><b>Look at the input too.</b> A 20,000 mAh power bank that takes in only 10 W needs most of a night to refill.</li>
      </ul>
      <h2>Can you take it on a plane?</h2>
      <p>Yes, in your hand baggage, never in a checked bag. Up to 100 Wh is generally allowed, 100 to 160 Wh needs the airline&apos;s approval, and above 160 Wh is not allowed. Some airlines also limit how many you may carry, so check yours before you fly.</p>
      <p>To find the watt-hours, multiply mAh by the battery voltage (usually 3.7 V) and divide by 1,000. For 20,000 mAh: 20,000 × 3.7 ÷ 1,000 = 74 Wh.</p>
      <h2>Signs of a poor one</h2>
      <ul>
        <li>No capacity in Wh and no maker&apos;s name printed on it. Airport security can refuse it too.</li>
        <li>A very high number at a very low price, or one that is surprisingly light. Battery cells have weight.</li>
        <li>It swells, gets very hot or smells. Stop using it at once and do not charge it again.</li>
      </ul>
      <p className="text-[14px] text-srizoni-muted">Sources: <Out href="https://www.iata.org/en/youandiata/travelers/batteries/">IATA on travelling with lithium batteries</Out> and <Out href="https://www.faa.gov/hazmat/packsafe/airline-passengers-and-batteries">the FAA on airline passengers and batteries</Out>.</p>
    </>,
  },
  {
    slug: "how-to-choose-a-fast-charger",
    title: "How to choose a fast charger",
    description: "How many watts your phone, tablet or laptop needs, what GaN, PD and PPS mean, and why the cable matters as much as the charger.",
    intro: "Buy a USB-C charger that supports Power Delivery (PD) and gives at least as many watts as your device can take.",
    published: DATE, updated: DATE,
    body: <>
      <h2>How many watts?</h2>
      <p>The watts your device accepts are in its manual or on the charger that came with it. These are typical figures.</p>
      <Table label="Typical charging power by device" head={["Device", "Typical power"]} rows={[["Earbuds, smartwatch", "5 W"], ["Phone", "18 to 45 W"], ["Tablet", "20 to 45 W"], ["Light laptop", "45 to 65 W"], ["Large or gaming laptop", "100 W or more"]]} />
      <p>A stronger charger does not harm your phone. The two agree on the power first, and the phone takes only what it can use.</p>
      <h2>What the words mean</h2>
      <ul>
        <li><b>PD (Power Delivery):</b> the common USB-C standard. It works with most phones, tablets and laptops.</li>
        <li><b>PPS:</b> a part of PD that adjusts the voltage in small steps. Some phones need it for their fastest speed.</li>
        <li><b>GaN (gallium nitride):</b> a material that wastes less energy, so the charger can be smaller. It does not charge faster by itself.</li>
        <li><b>Brand systems</b> with their own names often reach top speed only with that brand&apos;s charger and cable.</li>
      </ul>
      <h2>With several ports, read the small print</h2>
      <p>The big number is the total. A &ldquo;65 W, 3-port&rdquo; charger may give 65 W from one port alone, but split it, for example 45 W and 20 W, when two are in use. Check the numbers for each combination.</p>
      <h2>The cable matters too</h2>
      <p>An ordinary USB-C cable carries up to 60 W. For more, you need one marked for 100 W or 240 W. A weak cable is the usual reason a fast charger feels slow.</p>
      <h2>For use in Bangladesh</h2>
      <ul>
        <li>The label should say &ldquo;Input 100–240 V, 50/60 Hz&rdquo;. That covers our 220 V supply.</li>
        <li>Choose a plug that fits your sockets firmly. A loose adapter gets hot.</li>
        <li>If a charger buzzes, smells or becomes too hot to hold, stop using it.</li>
      </ul>
      <p className="text-[14px] text-srizoni-muted">Source: <Out href="https://www.usb.org/usb-charger-pd">USB Implementers Forum on USB Power Delivery</Out>.</p>
    </>,
  },
  {
    slug: "how-to-measure-clothes-size",
    title: "How to find your clothes size when you shop online",
    description: "Measure a shirt, panjabi or kameez that already fits you, compare it with the seller's size chart, and avoid most size returns.",
    intro: "Do not trust S, M or L. Measure something that already fits you well and compare it with the size chart of the product.",
    published: DATE, updated: DATE,
    body: <>
      <h2>Why letters are not enough</h2>
      <p>There is no fixed rule for what an M is. One shop&apos;s M can be another&apos;s L, so the only thing to compare is centimetres or inches.</p>
      <h2>Measure a piece that fits</h2>
      <p>Button it up, lay it flat on a table and smooth it out without stretching.</p>
      <Table label="What to measure on each piece" head={["Measure", "Where"]} rows={[["Chest", "Straight across, just under the armholes. Double it for the full chest."], ["Shoulder", "From one shoulder seam to the other, across the back."], ["Length", "From the highest point of the shoulder down to the hem."], ["Sleeve", "From the shoulder seam to the cuff."], ["Waist (trousers)", "Straight across the top. Double it."], ["Inseam (trousers)", "From the crotch seam down to the hem."]]} />
      <h2>Compare it with the chart</h2>
      <ul>
        <li><b>Is it a body or a garment size?</b> A garment chart gives the size of the clothes; a body chart gives yours. If the chart says body, measure yourself instead.</li>
        <li><b>Between two sizes,</b> take the larger one. It is easier to take in than to let out.</li>
        <li><b>Cotton can shrink</b> in the first wash. If it is not marked pre-washed, leave a little room.</li>
        <li><b>Panjabi, kurti and kameez:</b> look at the length too. The same chest size can come in very different lengths.</li>
        <li><b>Stretch fabric</b> can sit closer to the body; woven cotton and linen cannot.</li>
      </ul>
      <h2>When it arrives</h2>
      <p>Try it on over your usual clothes, with the tags still on. If it is not what was described, you have {RETURN_WINDOW_DAYS} days on Srizoni to <Link href="/returns">ask for a return</Link>. If a product has no size chart, <Link href="/contact">ask us</Link> before you order.</p>
    </>,
  },
];

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
