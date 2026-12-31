"use client";
export default function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="rounded-lg bg-srizoni-navy px-5 py-2.5 text-[14px] font-bold text-white print:hidden">Print</button>;
}
