import { notFound } from "next/navigation";

// Static help/policy pages linked from the footer. Text is placeholder policy copy for the owner to replace.
const PAGES: Record<string, { title: string; body: string[] }> = {
  about: { title: "About Srizoni", body: ["Srizoni is a Bangladeshi multi-vendor marketplace connecting trusted sellers with shoppers nationwide."] },
  careers: { title: "Careers", body: ["We are not hiring right now. Check back soon."] },
  returns: { title: "Return & refund policy", body: ["Items can be returned within 7 days of delivery if unused and in original packaging."] },
  shipping: { title: "Shipping info", body: ["Orders over ৳1,500 ship free. Otherwise a flat ৳60 delivery fee applies."] },
  "price-adjustment": { title: "Price adjustment", body: ["If the price drops within 30 days of your purchase, contact support for an adjustment."] },
  support: { title: "Support center", body: ["Need help with an order? Contact our support team from your account page."] },
  safety: { title: "Safety center", body: ["Srizoni will never ask for your password, a bKash or Nagad PIN, or a one-time code by SMS, phone or chat.", "Be careful with messages that rush you or link to a website that is not srizoni.com. If you are unsure, sign in to your account directly and check Your orders.", "Seen something suspicious? Tell us with the Contact form and include the order number or the product link."] },
  "purchase-protection": { title: "Srizoni purchase protection", body: ["If an item is damaged, wrong or not as described, you can return it within 7 days of delivery. The seller reviews your request and Srizoni steps in if you disagree.", "Wallet payments (bKash, Nagad) are checked by our team before your order ships, and refunds are sent back to you once the return is accepted.", "If the price drops within 30 days of your purchase, contact support for a price adjustment."] },
  payments: { title: "Payment methods", body: ["We accept bKash, Nagad and Cash on Delivery. Mobile-wallet payments are verified manually by our team."] },
};

export function generateMetadata({ params }: { params: { info: string } }) {
  return { title: PAGES[params.info]?.title ?? "Not found" };
}

export default function InfoPage({ params }: { params: { info: string } }) {
  const page = PAGES[params.info];
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8">
      <h1 className="text-2xl font-extrabold text-srizoni-navy">{page.title}</h1>
      <div className="mt-4 space-y-3 text-[14px] leading-7">{page.body.map((p, i) => <p key={i}>{p}</p>)}</div>
    </article>
  );
}
