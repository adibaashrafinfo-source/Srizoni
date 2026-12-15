"use client";
import { CheckCircle2, X, AlertCircle } from "lucide-react";
import { useToast } from "@/store/toastStore";

export default function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[1100] flex w-[min(92vw,360px)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex items-center gap-3 rounded-xl bg-srizoni-navy px-4 py-3 text-[13px] font-medium text-white shadow-lg">
          {t.tone === "success" ? <CheckCircle2 size={18} className="shrink-0 text-srizoni-mint" /> : <AlertCircle size={18} className="shrink-0 text-srizoni-orange" />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-white/70 hover:text-white">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
