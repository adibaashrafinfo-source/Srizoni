import type { Metadata } from "next";
import "./globals.css";
import PreviewBar from "@/components/layout/PreviewBar";
import { isDemo } from "@/lib/demo/mode";
import Providers from "@/components/Providers";
import { socialEnabled } from "@/lib/auth";
import { SITE_URL } from "@/lib/seo";

// Public pages set their own title, canonical link and share card with pageMeta(). No canonical here: every page would inherit it.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Srizoni — Shop smart in Bangladesh", template: "%s | Srizoni" },
  description: "Bangladesh's multi-vendor marketplace: lightning deals, trusted sellers, bKash, Nagad and cash on delivery.",
};

// srizoni.com is built with SRIZONI_FORCE_DEMO=1 (mock data, no database yet): the owner asked (2026-12-25) for no
// "Design preview" bar there. The Vercel design preview (no DATABASE_URL, flag unset) still shows it.
const liveSite = process.env.SRIZONI_FORCE_DEMO === "1";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only z-[100] rounded-full bg-white px-4 py-2 text-sm font-bold text-srizoni-navy focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content</a>
        <Providers social={socialEnabled} preview={isDemo}>{isDemo && !liveSite ? <PreviewBar /> : null}{children}</Providers>
      </body>
    </html>
  );
}
