"use client";
import Image from "next/image";
import Link from "next/link";
import { useUi } from "@/store/uiStore";

export default function SellerCenterHeader() {
  const openSignIn = useUi((s) => s.openSignIn);
  return (
    <header className="bg-srizoni-ink text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/sell" className="flex items-center gap-2.5 text-white hover:text-white" aria-label="Srizoni Seller Center">
          <span className="rounded-lg bg-white px-2 py-1"><Image src="/images/logo-480.webp" alt="Srizoni" width={96} height={30} className="h-6 w-auto" priority /></span>
          <span className="leading-tight"><span className="block text-[13px] font-extrabold">Seller Center</span></span>
        </Link>
        <nav className="flex items-center gap-3 text-[13px] font-semibold sm:gap-5" aria-label="Seller Center">
          <span className="hidden text-white/85 sm:inline">Bangladesh</span>
          <span className="hidden text-white/85 sm:inline">EN</span>
          <button type="button" onClick={openSignIn} className="text-white hover:text-srizoni-gold">Sign in</button>
          <a href="#apply" className="rounded-md bg-srizoni-orange px-4 py-1.5 font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">Sign up</a>
        </nav>
      </div>
    </header>
  );
}
