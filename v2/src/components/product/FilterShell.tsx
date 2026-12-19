"use client";
import { useEffect, useState } from "react";

/** Filters sit in a sidebar on desktop. On phones they live behind a "Filters" button and open as a bottom sheet. */
export default function FilterShell({ children, activeCount }: { children: React.ReactNode; activeCount: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-full border border-srizoni-navy px-4 py-1.5 text-[13px] font-bold text-srizoni-navy lg:hidden">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        Filters{activeCount ? ` (${activeCount})` : ""}
      </button>
      {open ? <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <aside
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        aria-label="Filters"
        className={open ? "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl lg:static lg:z-auto lg:max-h-none lg:rounded-2xl lg:shadow-none" : "hidden h-fit rounded-2xl bg-white p-4 lg:block"}
      >
        <div className="mb-2 flex items-center justify-between lg:hidden">
          <h2 className="text-base font-extrabold text-srizoni-navy">Filters</h2>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full px-3 py-1 text-[13px] font-semibold text-srizoni-muted">Close</button>
        </div>
        {children}
        {open ? <button type="button" onClick={() => setOpen(false)} className="mt-4 w-full rounded-full bg-srizoni-orange py-2.5 text-sm font-bold text-white lg:hidden">Show results</button> : null}
      </aside>
    </>
  );
}
