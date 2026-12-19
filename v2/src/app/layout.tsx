import type { Metadata } from "next";
import "./globals.css";
import PreviewBar from "@/components/layout/PreviewBar";
import { isDemo } from "@/lib/demo/mode";
import Providers from "@/components/Providers";
import { socialEnabled } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Srizoni — Shop smart in Bangladesh", template: "%s | Srizoni" },
  description: "Bangladesh's multi-vendor marketplace: lightning deals, trusted sellers, bKash, Nagad and cash on delivery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers social={socialEnabled} preview={isDemo}>{isDemo ? <PreviewBar /> : null}{children}</Providers>
      </body>
    </html>
  );
}
