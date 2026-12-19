"use client";
import "./globals.css";

// Used only when the root layout itself fails, so it cannot rely on anything the layout provides.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-extrabold text-srizoni-navy">Srizoni is having a problem</h1>
          <p className="mt-2 text-sm text-srizoni-muted">Please try again in a moment.</p>
          <button onClick={reset} className="mt-6 rounded-full bg-srizoni-orange px-6 py-2.5 text-sm font-bold text-white">Try again</button>
        </main>
      </body>
    </html>
  );
}
