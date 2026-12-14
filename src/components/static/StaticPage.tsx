import type { ReactNode } from "react";
import Footer from "@/components/home/Footer";

/** Plain text page shell for About, Terms and Contact. */
export default function StaticPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <main className="container static-page">
        <h1 className="static-page__title">{title}</h1>
        {children}
      </main>
      <Footer />
    </>
  );
}
