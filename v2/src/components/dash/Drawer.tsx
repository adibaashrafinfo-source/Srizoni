"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

/**
 * A button that opens a panel from the right with server-rendered content (children). Focus moves into the panel,
 * Tab stays inside it, Escape or the backdrop closes it, and focus returns to the button.
 */
export default function Drawer({ label, title, subtitle, children, buttonClassName }: { label: React.ReactNode; title: string; subtitle?: string; children: React.ReactNode; buttonClassName?: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("[data-close]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);
  function close() { setOpen(false); requestAnimationFrame(() => btn.current?.focus()); }
  return (
    <>
      <button ref={btn} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className={buttonClassName ?? "text-[13px] font-semibold text-dash-accent hover:underline"}>{label}</button>
      {open ? (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />
          <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="drawer-title" className="dash-drawer relative flex h-full w-full max-w-[520px] flex-col bg-dash-surface shadow-dash-xl">
            <div className="flex items-start justify-between gap-3 border-b border-dash-line px-5 py-4">
              <div className="min-w-0"><h2 id="drawer-title" className="truncate text-[18px] font-extrabold">{title}</h2>{subtitle ? <p className="text-[13px] text-dash-muted">{subtitle}</p> : null}</div>
              <button type="button" data-close onClick={close} aria-label="Close" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-dash-muted hover:bg-dash-subtle hover:text-dash-ink"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
