import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header variant="compact" />
      <main className="mx-auto max-w-page px-4 py-6">{children}</main>
      <Footer />
    </>
  );
}
