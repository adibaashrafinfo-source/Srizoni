import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import tokens from "../../design/design-tokens.json";

export const metadata: Metadata = {
  title: "Srizoni.com — Smart shopping. Better living.",
  description: "Multi-vendor marketplace",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Srizoni", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  // Pulled from the token file, so the browser theme colour never drifts from the design.
  themeColor: tokens.color.brand.primary,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
