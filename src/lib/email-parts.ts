/** Small pieces shared by the customer and vendor order emails (everything is escaped for the HTML part). */

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The short reference people quote: the last 8 characters of the order id. */
export const shortId = (id: string) => id.slice(-8);

/** One piece of an email, in plain text and in HTML. */
export type Block = { text: string[]; html: string[] };

export const para = (t: string): Block => ({ text: [t, ""], html: [`<p>${esc(t)}</p>`] });

export const linkPara = (label: string, url: string): Block => ({
  text: [`${label} ${url}`, ""],
  html: [`<p>${esc(label)} <a href="${esc(url)}">${esc(url)}</a></p>`],
});
