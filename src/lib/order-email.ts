import { prisma } from "@/lib/prisma";
import { mailConfig, sendMail } from "@/lib/mailer";
import { siteOrigin } from "@/lib/password-reset";
import { loadSiteContent } from "@/lib/site";
import { formatTaka, toMinor } from "@/lib/money";

/**
 * Emails to the customer about their order (UI-19):
 *   placed            the order was received, with how to pay
 *   paymentConfirmed  a bKash/Nagad payment was matched
 *   paymentFailed     it could not be matched; send the details again
 *   shipped           on its way, with courier tracking when there is one
 *   delivered         arrived; invites a review
 *   cancelled         the order was cancelled
 *
 * Sending never gets in the way of the order itself: it runs after the change
 * is saved, is not awaited, and a failure is only logged. With no mail
 * settings nothing is sent at all. Callers fire at the moment a change
 * actually happens (a guarded database update), so one change sends one email.
 */

export type OrderEmailKind = "placed" | "paymentConfirmed" | "paymentFailed" | "shipped" | "delivered" | "cancelled";

export type OrderEmailData = {
  orderId: string;
  customerName: string;
  paymentMethod: "BKASH" | "NAGAD" | "COD";
  lines: { store: string; title: string; variantLabel: string | null; quantity: number; lineTotalMinor: number }[];
  subtotalMinor: number;
  deliveryMinor: number;
  discountMinor: number;
  couponCode: string | null;
  totalMinor: number;
  shipTo: { name: string; phone: string; address: string };
  /** Page where the customer follows the order, or null when the site address is unknown. */
  orderUrl: string | null;
  /** The number to pay to for bKash/Nagad, or "" when none is published. */
  walletNumber: string;
  parcels: { store: string; trackingCode: string | null; trackingUrl: string | null }[];
};

const METHOD_LABEL = { BKASH: "bKash", NAGAD: "Nagad", COD: "cash on delivery" } as const;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const shortId = (id: string) => id.slice(-8);
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

type Block = { text: string[]; html: string[] };
const para = (t: string): Block => ({ text: [t, ""], html: [`<p>${esc(t)}</p>`] });
const linkPara = (label: string, url: string): Block => ({ text: [`${label} ${url}`, ""], html: [`<p>${esc(label)} <a href="${esc(url)}">${esc(url)}</a></p>`] });

function itemsBlock(d: OrderEmailData): Block {
  const text: string[] = [];
  const rows: string[] = [];
  const stores = [...new Set(d.lines.map((l) => l.store))];
  for (const store of stores) {
    text.push(`From ${store}:`);
    rows.push(`<tr><th colspan="3" align="left">From ${esc(store)}</th></tr>`);
    for (const l of d.lines.filter((x) => x.store === store)) {
      const name = l.variantLabel ? `${l.title} (${l.variantLabel})` : l.title;
      text.push(`  ${name} x${l.quantity}  ${formatTaka(l.lineTotalMinor)}`);
      rows.push(`<tr><td>${esc(name)}</td><td>x${l.quantity}</td><td align="right">${esc(formatTaka(l.lineTotalMinor))}</td></tr>`);
    }
  }
  text.push("", `Subtotal: ${formatTaka(d.subtotalMinor)}`, `Delivery: ${formatTaka(d.deliveryMinor)}`);
  rows.push(`<tr><td colspan="2">Subtotal</td><td align="right">${esc(formatTaka(d.subtotalMinor))}</td></tr>`, `<tr><td colspan="2">Delivery</td><td align="right">${esc(formatTaka(d.deliveryMinor))}</td></tr>`);
  if (d.discountMinor > 0) {
    const label = `Discount${d.couponCode ? ` (${d.couponCode})` : ""}`;
    text.push(`${label}: -${formatTaka(d.discountMinor)}`);
    rows.push(`<tr><td colspan="2">${esc(label)}</td><td align="right">-${esc(formatTaka(d.discountMinor))}</td></tr>`);
  }
  text.push(`Total: ${formatTaka(d.totalMinor)}`, "");
  rows.push(`<tr><th colspan="2" align="left">Total</th><th align="right">${esc(formatTaka(d.totalMinor))}</th></tr>`);
  return { text, html: [`<table cellpadding="4" cellspacing="0">${rows.join("")}</table>`] };
}

function addressBlock(d: OrderEmailData): Block {
  // One line: join the address lines with ", " without doubling a comma the customer already typed.
  const addr = d.shipTo.address
    .split(/\r?\n/)
    .map((l) => l.trim().replace(/,+$/, "").trim())
    .filter(Boolean)
    .join(", ");
  return {
    text: ["Delivering to:", `  ${d.shipTo.name}, ${d.shipTo.phone}`, `  ${addr}`, ""],
    html: [`<p>Delivering to:<br>${esc(d.shipTo.name)}, ${esc(d.shipTo.phone)}<br>${esc(addr)}</p>`],
  };
}

function trackingBlock(d: OrderEmailData): Block {
  const withCode = d.parcels.filter((p) => p.trackingCode);
  if (withCode.length === 0) return para("We will share the courier tracking code once it is available. You can also follow the order on the site.");
  const text = ["Courier tracking:"];
  const items: string[] = [];
  for (const p of withCode) {
    const link = p.trackingUrl ? ` ${p.trackingUrl}` : "";
    text.push(`  ${p.store}: ${p.trackingCode}${link}`);
    items.push(`<li>${esc(p.store)}: ${p.trackingUrl ? `<a href="${esc(p.trackingUrl)}">${esc(p.trackingCode as string)}</a>` : esc(p.trackingCode as string)}</li>`);
  }
  text.push("");
  return { text, html: ["<p>Courier tracking:</p>", `<ul>${items.join("")}</ul>`] };
}

/** The subject and bodies for one kind of email. Pure: no database, no network. */
export function buildOrderEmail(kind: OrderEmailKind, d: OrderEmailData): { subject: string; text: string; html: string } {
  const ref = shortId(d.orderId);
  const blocks: Block[] = [para(`Hi ${firstName(d.customerName)},`)];
  let subject: string;

  switch (kind) {
    case "placed": {
      subject = `We received your order ${ref} — Srizoni.com`;
      blocks.push(para(`Thank you for your order. Your order number is ${d.orderId} (short reference ${ref}).`), itemsBlock(d), addressBlock(d));
      if (d.paymentMethod === "COD") {
        blocks.push(para(`Payment: cash on delivery. Please keep ${formatTaka(d.totalMinor)} ready when the parcel arrives.`));
      } else if (d.walletNumber) {
        blocks.push(
          para(`Payment: please send ${formatTaka(d.totalMinor)} by ${METHOD_LABEL[d.paymentMethod]} (Send Money) to ${d.walletNumber}, then enter the transaction ID and the number you paid from on your order page. We start processing once we have matched your payment.`),
        );
      } else {
        blocks.push(para(`Payment: ${METHOD_LABEL[d.paymentMethod]}. Our payment number is not published yet. Please contact us with your order number and we will tell you where to send ${formatTaka(d.totalMinor)}.`));
      }
      break;
    }
    case "paymentConfirmed":
      subject = `Payment received for order ${ref} — Srizoni.com`;
      blocks.push(para(`We have confirmed your ${METHOD_LABEL[d.paymentMethod]} payment of ${formatTaka(d.totalMinor)} for order ${ref}. Thank you. We will start preparing your order.`));
      break;
    case "paymentFailed":
      subject = `We could not match your payment for order ${ref} — Srizoni.com`;
      blocks.push(
        para(`We could not match your ${METHOD_LABEL[d.paymentMethod]} payment for order ${ref}. Please check the transaction ID and the number you paid from, then send them again on your order page.`),
      );
      break;
    case "shipped":
      subject = `Your order ${ref} is on its way — Srizoni.com`;
      blocks.push(para(`Good news: your order ${ref} has been shipped.`), trackingBlock(d), addressBlock(d));
      if (d.paymentMethod === "COD") blocks.push(para(`Please keep ${formatTaka(d.totalMinor)} ready to pay the delivery person in cash.`));
      break;
    case "delivered":
      subject = `Your order ${ref} was delivered — Srizoni.com`;
      blocks.push(para(`Your order ${ref} is marked as delivered. We hope you enjoy it. If you have a minute, a review helps other shoppers; you can write one from your order page.`));
      break;
    case "cancelled":
      subject = `Your order ${ref} was cancelled — Srizoni.com`;
      blocks.push(para(`Your order ${ref} has been cancelled.`));
      if (d.paymentMethod !== "COD") blocks.push(para("If you already sent a payment for it, please contact us with your order number and we will sort it out."));
      break;
  }
  if (d.orderUrl) blocks.push(linkPara("Follow your order:", d.orderUrl));
  blocks.push(para("Srizoni.com"));

  return { subject, text: blocks.flatMap((b) => b.text).join("\n"), html: blocks.flatMap((b) => b.html).join("\n") };
}

/** Load the order and send one email. Never throws. */
export async function notifyOrder(orderId: string, kind: OrderEmailKind): Promise<void> {
  try {
    if (!mailConfig()) return; // email is not set up: nothing to do
    const [order, site] = await Promise.all([
      prisma.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          paymentMethod: true,
          subtotal: true,
          deliveryFee: true,
          discount: true,
          couponCode: true,
          total: true,
          shippingName: true,
          shippingPhone: true,
          shippingAddress: true,
          customer: { select: { name: true, email: true } },
          items: {
            select: { quantity: true, lineTotal: true, variantLabel: true, product: { select: { title: true } }, vendor: { select: { storeName: true } } },
            orderBy: { id: "asc" },
          },
          courierBookings: {
            where: { status: { in: ["booked", "delivered"] } },
            select: { trackingCode: true, trackingUrl: true, vendor: { select: { storeName: true } } },
          },
        },
      }),
      loadSiteContent(),
    ]);
    if (!order) return;

    const origin = siteOrigin();
    const wallet = order.paymentMethod === "BKASH" ? site.settings["pay.bkash.number"] : order.paymentMethod === "NAGAD" ? site.settings["pay.nagad.number"] : "";
    const mail = buildOrderEmail(kind, {
      orderId: order.id,
      customerName: order.customer.name,
      paymentMethod: order.paymentMethod,
      lines: order.items.map((i) => ({
        store: i.vendor.storeName,
        title: i.product.title,
        variantLabel: i.variantLabel,
        quantity: i.quantity,
        lineTotalMinor: toMinor(i.lineTotal),
      })),
      subtotalMinor: toMinor(order.subtotal),
      deliveryMinor: toMinor(order.deliveryFee),
      discountMinor: toMinor(order.discount),
      couponCode: order.couponCode,
      totalMinor: toMinor(order.total),
      shipTo: { name: order.shippingName, phone: order.shippingPhone, address: order.shippingAddress },
      orderUrl: origin ? `${origin}/account/orders/${order.id}` : null,
      walletNumber: wallet ?? "",
      parcels: order.courierBookings.map((b) => ({ store: b.vendor.storeName, trackingCode: b.trackingCode, trackingUrl: b.trackingUrl })),
    });
    const result = await sendMail({ to: order.customer.email, ...mail });
    if (!result.ok) console.error(`order email (${kind}) failed:`, result.error);
  } catch (err) {
    console.error(`order email (${kind}) failed:`, err instanceof Error ? err.message : "unknown error");
  }
}

/** Fire and forget: the order change that called this has already been saved. */
export function fireOrderEmail(orderId: string, kind: OrderEmailKind): void {
  void notifyOrder(orderId, kind);
}

/**
 * Which email, if any, an admin change should send. A status email wins over a
 * payment one; cash on delivery has no "payment confirmed" email (cash is
 * collected at the door and the delivered email covers it).
 */
export function emailForChange(
  before: { status: string; paymentStatus: string; paymentMethod: string },
  after: { status: string; paymentStatus: string },
): OrderEmailKind | null {
  if (after.status !== before.status) {
    if (after.status === "SHIPPED") return "shipped";
    if (after.status === "DELIVERED") return "delivered";
    if (after.status === "CANCELLED") return "cancelled";
  }
  if (before.paymentMethod !== "COD" && after.paymentStatus !== before.paymentStatus && after.status !== "CANCELLED") {
    if (after.paymentStatus === "VERIFIED") return "paymentConfirmed";
    if (after.paymentStatus === "FAILED") return "paymentFailed";
  }
  return null;
}
