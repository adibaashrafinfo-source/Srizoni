"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-5xl font-extrabold text-srizoni-pink" aria-hidden="true">Oops</p>
      <h1 className="mt-2 text-2xl font-extrabold text-srizoni-navy">Something went wrong</h1>
      <p className="mt-2 text-sm text-srizoni-muted">Nothing is lost: your cart and orders are safe. Please try again.{error.digest ? ` (Reference ${error.digest})` : ""}</p>
      <div className="mt-6 flex gap-3 text-sm font-bold">
        <button onClick={reset} className="rounded-full bg-srizoni-orange px-6 py-2.5 text-white">Try again</button>
        <Link href="/" className="rounded-full border border-srizoni-navy px-6 py-2.5 text-srizoni-navy">Go home</Link>
      </div>
    </main>
  );
}
