"use client";
import { useState } from "react";
import Link from "next/link";

export default function Helpful({ slug }: { slug: string }) {
  const [v, setV] = useState<"" | "yes" | "no">("");
  return (
    <div className="mt-8 border-t border-dash-line shadow-dash-xs pt-4" data-slug={slug}>
      {v === "" ? (
        <div className="flex flex-wrap items-center gap-3 text-[14px]"><span className="font-semibold text-srizoni-ink">Was this article helpful?</span>
          <button onClick={() => setV("yes")} className="rounded-full border border-srizoni-ink px-4 py-1.5 font-semibold hover:bg-srizoni-bg">Yes</button>
          <button onClick={() => setV("no")} className="rounded-full border border-srizoni-ink px-4 py-1.5 font-semibold hover:bg-srizoni-bg">No</button></div>
      ) : v === "yes" ? <p className="text-[14px] font-semibold text-srizoni-green" role="status">Thanks for letting us know.</p>
        : <p className="text-[14px] text-srizoni-ink" role="status">Sorry about that. <Link href="/account/support/contact" className="font-semibold">Contact us</Link> and a person will help.</p>}
    </div>
  );
}
