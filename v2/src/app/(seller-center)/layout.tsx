import Link from "next/link";
import SellerCenterHeader from "@/components/sell/SellerCenterHeader";

// The seller landing page has its own dark header and footer, like a seller portal, not the shop's.
export default function SellerCenterLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <SellerCenterHeader />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <footer className="bg-srizoni-ink px-4 py-6 text-center text-[12px] text-white/80">
        <p>© {new Date().getFullYear()} Srizoni.com · <Link href="/terms" className="text-white underline">Seller terms</Link> · <Link href="/privacy" className="text-white underline">Privacy policy</Link> · <Link href="/" className="text-white underline">Back to the shop</Link></p>
      </footer>
    </div>
  );
}
