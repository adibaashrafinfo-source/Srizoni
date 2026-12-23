"use client";
import { useEffect, useRef, useState } from "react";

/**
 * A header menu that opens when you point at it (a short delay avoids flicker), when you tap it, or with the keyboard
 * (Enter / Space / Down arrow), and closes when the pointer leaves, on Escape or on a click outside.
 */
export default function HoverMenu({ id, label, trigger, className = "", panelClassName = "", children }: {
  id: string; label: string; trigger: React.ReactNode; className?: string; panelClassName?: string; children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const box = useRef<HTMLDivElement>(null);
  const show = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(true), 30); };
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 260); };
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, [open]);
  return (
    <div ref={box} className={`relative ${className}`} onMouseMove={() => { if (!open) show(); }} onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hide}>
      <button type="button" aria-label={label} aria-expanded={open} aria-haspopup="true" aria-controls={id} onClick={() => setOpen((v) => !v)} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); } }}>
        {trigger}
      </button>
      {open ? <div id={id} className={`absolute right-0 top-full z-50 pt-2 ${panelClassName}`}><div className="menu-pop">{children(close)}</div></div> : null}
    </div>
  );
}
