import { prisma } from "@/lib/prisma";
import { mailConfig, sendMail } from "@/lib/mailer";
import { siteOrigin } from "@/lib/password-reset";
import { formatTaka, toMinor } from "@/lib/money";
import { esc, linkPara, para, shortId, type Block } from "@/lib/email-parts";

/**
 * Emails to each store that has items in an order (UI-22):
 *   new        an order came in for your items
 *   paid       a bKash/Nagad payment was confirmed: go ahead
 *   cancelled  the order was cancelled: do not send the items
 *
 * A store sees only its own items and its own money, the same as its Orders page.
 * Customer name, phone and address are never in these emails: the courier booking is
 * done by the admin, and the portal does not show them to stores either.
 *
 * Like the customer emails these run after the change is saved, are not awaited, and
 * a failure is only logged. One email per store, however many items it has in the order.
 */

export type VendorEmailKind = "new" | "paid" | "cancelled";

export type VendorOrderEmailData = {
  orderId: string;
  storeName: string;
  ownerName: string;
  paymentMethod: "BKASH" | "NAGAD" | "COD";
  /** This store's items only. */
  lines: { title: string; variantLabel: string | null; quantity: number; lineTotalMinor: number; commissionPct: number; commissionMinor: number; payableMinor: number }[];
  /** The store's Orders page, or null when the site address is unknown. */
  ordersUrl: string | null;
};

const METHOD_LABEL = { BKASH: "bKash", NAGAD: "Nagad", COD: "cash on delivery" } as const;
/** One line, single spaces: a store name is typed by the store and must never be able to split a header. */
const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

function itemsBlock(d: VendorOrderEmailData): Block {
  const text: string[] = [];
  const rows: string[] = [`<tr><th align="left">Item</th><th>Qty</th><th align="right">Price</th><th align="right">Your share</th></tr>`];
  let payable = 0;
  for (const l of d.lines) {
    const name = l.variantLabel ? `${l.title} (${l.variantLabel})` : l.title;
    payable += l.payableMinor;
    text.push(`  ${name} x${l.quantity}  ${formatTaka(l.lineTotalMinor)}  (commission ${l.commissionPct}% = ${formatTaka(l.commissionMinor)}, you receive ${formatTaka(l.payableMinor)})`);
    rows.push(`<tr><td>${esc(name)}</td><td align="center">${l.quantity}</td><td align="right">${esc(formatTaka(l.lineTotalMinor))}</td><td align="right">${esc(formatTaka(l.payableMinor))}</td></tr>`);
  }
  text.push("", `Your total for this order: ${formatTaka(payable)}`, "");
  rows.push(`<tr><th colspan="3" align="left">Your total for this order</th><th align="right">${esc(formatTaka(payable))}</th></tr>`);
  return { text, html: [`<table cellpadding="4" cellspacing="0">${rows.join("")}</table>`] };
}

/** The subject and bodies for one kind of store email. Pure: no database, no network. */
export function buildVendorOrderEmail(kind: VendorEmailKind, d: VendorOrderEmailData): { subject: string; text: string; html: string } {
  const ref = shortId(d.orderId);
  const method = METHOD_LABEL[d.paymentMethod];
  const blocks: Block[] = [para(`Hi ${firstName(d.ownerName)},`)];
  let subject: string;

  switch (kind) {
    case "new":
      subject = `New order ${ref} for ${oneLine(d.storeName)} — Srizoni.com`;
      blocks.push(para(`${d.storeName} has a new order (reference ${ref}). These are your items in it:`), itemsBlock(d));
      blocks.push(
        d.paymentMethod === "COD"
          ? para("Payment: cash on delivery. The courier collects the cash from the customer, so you can prepare the items now.")
          : para(`Payment: ${method}. We are waiting for the customer's payment to be confirmed. Please wait for our next email before sending these items out.`),
      );
      break;
    case "paid":
      subject = `Payment confirmed for order ${ref} — Srizoni.com`;
      blocks.push(para(`The customer's ${method} payment for order ${ref} has been confirmed. You can go ahead and prepare your items:`), itemsBlock(d));
      break;
    case "cancelled":
      subject = `Order ${ref} was cancelled — Srizoni.com`;
      blocks.push(para(`Order ${ref} has been cancelled. Please do not send these items out:`), itemsBlock(d));
      blocks.push(para("If a parcel has already left your hands, please contact us with the order reference."));
      break;
  }
  if (d.ordersUrl) blocks.push(linkPara("See your orders:", d.ordersUrl));
  blocks.push(para("Srizoni.com"));

  return { subject, text: blocks.flatMap((b) => b.text).join("\n"), html: blocks.flatMap((b) => b.html).join("\n") };
}

/** Load the order and send one email per store in it. Never throws. */
export async function notifyVendors(orderId: string, kind: VendorEmailKind): Promise<void> {
  try {
    if (!mailConfig()) return; // email is not set up: nothing to do
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        paymentMethod: true,
        items: {
          select: {
            quantity: true,
            lineTotal: true,
            commissionPct: true,
            commissionAmt: true,
            vendorPayable: true,
            variantLabel: true,
            product: { select: { title: true } },
            vendor: { select: { id: true, storeName: true, user: { select: { name: true, email: true } } } },
          },
          orderBy: { id: "asc" },
        },
      },
    });
    if (!order) return;

    const origin = siteOrigin();
    const stores = new Map<string, { storeName: string; ownerName: string; email: string; lines: VendorOrderEmailData["lines"] }>();
    for (const i of order.items) {
      let s = stores.get(i.vendor.id);
      if (!s) {
        s = { storeName: i.vendor.storeName, ownerName: i.vendor.user.name, email: i.vendor.user.email, lines: [] };
        stores.set(i.vendor.id, s);
      }
      s.lines.push({
        title: i.product.title,
        variantLabel: i.variantLabel,
        quantity: i.quantity,
        lineTotalMinor: toMinor(i.lineTotal),
        commissionPct: Number(i.commissionPct),
        commissionMinor: toMinor(i.commissionAmt),
        payableMinor: toMinor(i.vendorPayable),
      });
    }

    await Promise.all(
      [...stores.values()].map(async (s) => {
        try {
          const mail = buildVendorOrderEmail(kind, {
            orderId: order.id,
            storeName: s.storeName,
            ownerName: s.ownerName,
            paymentMethod: order.paymentMethod,
            lines: s.lines,
            ordersUrl: origin ? `${origin}/vendor/orders` : null,
          });
          const result = await sendMail({ to: s.email, ...mail });
          if (!result.ok) console.error(`vendor order email (${kind}) failed:`, result.error);
        } catch (err) {
          console.error(`vendor order email (${kind}) failed:`, err instanceof Error ? err.message : "unknown error");
        }
      }),
    );
  } catch (err) {
    console.error(`vendor order email (${kind}) failed:`, err instanceof Error ? err.message : "unknown error");
  }
}

/** Fire and forget: the order change that called this has already been saved. */
export function fireVendorEmails(orderId: string, kind: VendorEmailKind): void {
  void notifyVendors(orderId, kind);
}

/**
 * Which store email, if any, an admin change sends. Unlike the customer email there is no
 * "one wins": cancelling tells the stores to stop, and a prepaid payment being verified tells
 * them to go ahead even when the same change also moves the status. Cash on delivery has no
 * "paid" email (the courier collects the cash), and a cancelled order never gets one.
 */
export function vendorEmailForChange(
  before: { status: string; paymentStatus: string; paymentMethod: string },
  after: { status: string; paymentStatus: string },
): VendorEmailKind | null {
  if (after.status === "CANCELLED") return before.status !== "CANCELLED" ? "cancelled" : null;
  if (before.paymentMethod !== "COD" && before.paymentStatus !== "VERIFIED" && after.paymentStatus === "VERIFIED") return "paid";
  return null;
}
