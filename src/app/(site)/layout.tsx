import Header from "@/components/Header";

/**
 * The storefront frame: the sticky header (and each page's own footer) wraps every
 * public and customer page. The admin panel and vendor portal live in the (portal)
 * group instead, which has its own application shell and no storefront header.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
