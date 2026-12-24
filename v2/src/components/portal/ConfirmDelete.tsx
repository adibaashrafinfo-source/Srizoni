"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useToast } from "@/store/toastStore";

/**
 * Delete button with a confirmation dialog. Sends DELETE to `endpoint`; on success shows `done`, then goes to
 * `afterHref` (or refreshes the current page).
 */
export default function ConfirmDelete({ endpoint, name, title, message, done = "Deleted", afterHref, compact = false }: { endpoint: string; name: string; title: string; message: string; done?: string; afterHref?: string; compact?: boolean }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  function close() { setOpen(false); opener.current?.focus(); }

  async function run() {
    setBusy(true);
    const res = await fetch(endpoint, { method: "DELETE" });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { close(); return show(data.error ?? "Could not delete", "error"); }
    setOpen(false);
    show(done);
    if (afterHref) router.push(afterHref);
    router.refresh();
  }

  return (
    <>
      <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label={`Delete ${name}`} title="Delete"
        className={compact ? "grid h-9 w-9 max-md:h-11 max-md:w-11 place-items-center rounded-lg text-dash-muted hover:bg-srizoni-pink/10 hover:text-dash-danger" : "inline-flex h-11 items-center gap-1.5 rounded-xl border border-dash-danger/30 bg-dash-surface px-4 text-[14px] font-bold text-dash-danger hover:bg-dash-danger-soft sm:h-10"}>
        <Trash2 aria-hidden="true" className="h-4 w-4" />{compact ? null : "Delete"}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-4" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-msg" className="w-full max-w-sm rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6 shadow-2xl">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-srizoni-pink/10 text-dash-danger"><Trash2 aria-hidden="true" className="h-5 w-5" /></span>
            <h2 id="del-title" className="mt-3 text-lg font-extrabold text-dash-ink">{title}</h2>
            <p id="del-msg" className="mt-1 text-[13px] text-dash-muted">{message}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button ref={cancelRef} type="button" onClick={close} className="rounded-xl border border-dash-line px-5 py-2 text-[13px] font-bold text-dash-ink hover:bg-dash-subtle">Cancel</button>
              <button type="button" onClick={run} disabled={busy} className="rounded-xl bg-dash-danger px-5 py-2 text-[13px] font-bold text-dash-on-fill hover:opacity-90 disabled:opacity-60">{busy ? "Deleting…" : "Yes, delete"}</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
