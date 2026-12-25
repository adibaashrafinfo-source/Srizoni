import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const dynamic = "force-dynamic";
// Private pages: kept out of search results.
export const metadata: import("next").Metadata = { robots: { index: false, follow: false } };

export default function CompactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header variant="compact" />
      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-page px-4 py-6">{children}</main>
      <Footer />
    </>
  );
}
