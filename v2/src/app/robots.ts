import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Everyone may read the shop, AI search engines included. Private pages are not listed here on purpose: they send a
// "noindex" header (next.config.js), which a crawler can only see if it is allowed to open them.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/preview/"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
