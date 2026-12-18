import T from "./T";
import { ShieldCheck, Lock, Truck } from "lucide-react";

export default function TrustBar() {
  return (
    <div className="bg-srizoni-green text-white">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-center gap-x-8 gap-y-1 px-4 py-2 text-[13px] font-semibold">
        <span className="inline-flex items-center gap-1.5 font-extrabold"><ShieldCheck size={14} /><T k="Why choose Srizoni?" /></span>
        <span aria-hidden className="hidden text-white/40 sm:inline">|</span>
        <span className="inline-flex items-center gap-1.5"><Lock size={14} /><T k="Secure privacy" /></span>
        <span aria-hidden className="hidden text-white/40 sm:inline">|</span>
        <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /><T k="Safe payments" /></span>
        <span aria-hidden className="hidden text-white/40 sm:inline">|</span>
        <span className="inline-flex items-center gap-1.5"><Truck size={14} /><T k="Delivery guarantee" /></span>
      </div>
    </div>
  );
}
