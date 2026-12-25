/** Public address of the shop, used for canonical links, the sitemap, social cards and structured data. */
export const SITE_URL = (process.env.SITE_URL || "https://srizoni.com").replace(/\/+$/, "");
export const SITE_NAME = "Srizoni";

/** Absolute URL for a path or an already-absolute link (product photos can be either). */
export function absUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** JSON for a <script type="application/ld+json">: "<" is escaped so no value can close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
