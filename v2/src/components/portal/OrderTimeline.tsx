import T from "@/components/layout/T";
import LocalDate from "@/components/layout/LocalDate";
import { Check, PackageCheck, PackageOpen, ShoppingBag, Truck, XCircle } from "lucide-react";

const STEPS = [
  { key: "pending", label: "Order placed", icon: ShoppingBag },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "processing", label: "Packing", icon: PackageOpen },
  { key: "shipped", label: "On the way", icon: Truck },
  { key: "delivered", label: "Delivered", icon: PackageCheck },
] as const;

/** Where an order is, from its status. Each step shows the time it was reached (from the order history). */
export type TimelineEvent = { status: string; createdAt: Date };


export default function OrderTimeline({ status, events = [], placedAt }: { status: string; events?: TimelineEvent[]; placedAt?: Date }) {
  if (status === "cancelled" || status === "returned") {
    return <div className="flex items-center gap-2 rounded-xl bg-[#c0262d]/10 p-4 text-sm font-bold capitalize text-[#c0262d]"><XCircle size={20} /><T k={`Order ${status}`} />{events.at(-1)?.status === status ? <span className="font-normal text-srizoni-muted"> · <LocalDate value={events.at(-1)!.createdAt} style="short" /></span> : null}</div>;
  }
  const idx = Math.max(0, STEPS.findIndex((s) => s.key === status));
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {STEPS.map(({ key, label, icon: Icon }, i) => {
        const done = i <= idx;
        const at = events.filter((e) => e.status === key).at(-1)?.createdAt ?? (key === "pending" ? placedAt : undefined);
        return (
          <li key={key} className="relative text-center" aria-current={i === idx ? "step" : undefined}>
            {i > 0 ? <span className={`absolute right-1/2 top-5 h-0.5 w-full ${i <= idx ? "bg-srizoni-green" : "bg-[#ddd]"}`} aria-hidden /> : null}
            <span className={`relative mx-auto grid h-10 w-10 place-items-center rounded-full ${done ? "bg-srizoni-green text-white" : "bg-srizoni-bg text-srizoni-faint"}`}><Icon size={18} /></span>
            <span className={`mt-1.5 block text-[11px] leading-tight sm:text-[12px] ${done ? "font-bold text-srizoni-navy" : "text-srizoni-faint"}`}><T k={label} /></span>
            {at ? <span className="block text-[10px] leading-tight text-srizoni-muted sm:text-[11px]"><LocalDate value={at} style="short" /></span> : null}
          </li>
        );
      })}
    </ol>
  );
}
