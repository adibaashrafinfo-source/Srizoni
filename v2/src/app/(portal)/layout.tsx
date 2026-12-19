import Header from "@/components/layout/Header";
import MobileTabBar from "@/components/layout/MobileTabBar";
import Footer from "@/components/layout/Footer";

export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header variant="compact" />
      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-page px-4 py-6 pb-24 md:pb-6">{children}</main>
      <Footer />
      <MobileTabBar />
    </>
  );
}
