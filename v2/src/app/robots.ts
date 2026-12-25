import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Private areas stay out of search results. Vercel builds are design previews and are never indexed.
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/seller", "/account", "/cart", "/checkout", "/order-success", "/api/", "/preview/", "/wishlist"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
