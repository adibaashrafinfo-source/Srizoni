import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Your Marketplace", // TODO(brand): replace with the real brand name
  description: "Multi-vendor marketplace",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Srizoni", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FF6A00",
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
