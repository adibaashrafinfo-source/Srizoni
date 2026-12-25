import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Page not found" };

const links: [string, string][] = [["/", "Home"], ["/search", "All products"], ["/cart", "Cart"], ["/account/orders", "My orders"], ["/contact", "Contact us"]];

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <Link href="/" aria-label="Srizoni home"><Image src="/images/logo-480.webp" alt="Srizoni" width={140} height={46} priority className="h-11 w-auto" /></Link>
      <p className="mt-8 text-6xl font-extrabold text-srizoni-orange" aria-hidden="true">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-srizoni-navy">We could not find that page</h1>
      <p className="mt-2 text-sm text-srizoni-muted">The link may be old, or the product may have sold out and been removed.</p>
      <form action="/search" className="mt-6 flex w-full max-w-sm overflow-hidden rounded-full border-2 border-srizoni-orange bg-white">
        <input name="q" aria-label="Search products" placeholder="Search products" className="min-w-0 flex-1 px-4 py-2 text-sm outline-none" />
        <button className="bg-srizoni-orange px-5 text-sm font-bold text-white">Search</button>
      </form>
      <ul className="mt-6 flex flex-wrap justify-center gap-2 text-[13px] font-semibold">
        {links.map(([href, label]) => <li key={href}><Link href={href} className="rounded-full border border-[#ddd] bg-white px-4 py-1.5">{label}</Link></li>)}
      </ul>
    </main>
  );
}
