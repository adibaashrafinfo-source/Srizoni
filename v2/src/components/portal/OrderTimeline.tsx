import { Check, PackageCheck, PackageOpen, ShoppingBag, Truck, XCircle } from "lucide-react";

const STEPS = [
  { key: "pending", label: "Order placed", icon: ShoppingBag },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "processing", label: "Packing", icon: PackageOpen },
  { key: "shipped", label: "On the way", icon: Truck },
  { key: "delivered", label: "Delivered", icon: PackageCheck },
] as const;

/** Where an order is, from its status. (The database keeps the current status, not a per-step history.) */
export default function OrderTimeline({ status }: { status: string }) {
  if (status === "cancelled" || status === "returned") {
    return <div className="flex items-center gap-2 rounded-xl bg-[#c0262d]/10 p-4 text-sm font-bold capitalize text-[#c0262d]"><XCircle size={20} />Order {status}</div>;
  }
  const idx = Math.max(0, STEPS.findIndex((s) => s.key === status));
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {STEPS.map(({ key, label, icon: Icon }, i) => {
        const done = i <= idx;
        return (
          <li key={key} className="relative text-center" aria-current={i === idx ? "step" : undefined}>
            {i > 0 ? <span className={`absolute right-1/2 top-5 h-0.5 w-full ${i <= idx ? "bg-srizoni-green" : "bg-[#ddd]"}`} aria-hidden /> : null}
            <span className={`relative mx-auto grid h-10 w-10 place-items-center rounded-full ${done ? "bg-srizoni-green text-white" : "bg-srizoni-bg text-srizoni-faint"}`}><Icon size={18} /></span>
            <span className={`mt-1.5 block text-[11px] leading-tight sm:text-[12px] ${done ? "font-bold text-srizoni-navy" : "text-srizoni-faint"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
