import type { Metadata } from "next";
import "./globals.css";
import PreviewBar from "@/components/layout/PreviewBar";
import { isDemo } from "@/lib/demo/mode";
import Providers from "@/components/Providers";
import { socialEnabled } from "@/lib/auth";
import { SITE_URL, SITE_NAME, jsonLd } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "Srizoni — Shop smart in Bangladesh", template: "%s | Srizoni" },
  description: "Bangladesh's multi-vendor marketplace: lightning deals, trusted sellers, bKash, Nagad and cash on delivery.",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_BD", url: "/", images: [{ url: "/logo.webp", alt: SITE_NAME }] },
  twitter: { card: "summary_large_image" },
};

// Organization + WebSite (with the site search box) for search engines; plain facts only.
const siteSchema = [
  { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/logo.webp` },
  { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={search_term_string}`, "query-input": "required name=search_term_string" } },
];

// srizoni.com is built with SRIZONI_FORCE_DEMO=1 (mock data, no database yet): the owner asked (2026-12-25) for no
// "Design preview" bar there. The Vercel design preview (no DATABASE_URL, flag unset) still shows it.
const liveSite = process.env.SRIZONI_FORCE_DEMO === "1";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(siteSchema) }} />
        <a href="#main" className="sr-only z-[100] rounded-full bg-white px-4 py-2 text-sm font-bold text-srizoni-navy focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content</a>
        <Providers social={socialEnabled} preview={isDemo}>{isDemo && !liveSite ? <PreviewBar /> : null}{children}</Providers>
      </body>
    </html>
  );
}
