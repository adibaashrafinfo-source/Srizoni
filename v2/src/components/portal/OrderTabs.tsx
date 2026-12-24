import Link from "next/link";
import { ClipboardList, Clock, PackageCheck, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { ORDER_TABS, type OrderTabKey } from "@/lib/order-tabs";

const ICON: Record<OrderTabKey, LucideIcon> = { all: ClipboardList, processing: Clock, shipped: Truck, delivered: PackageCheck, returns: RotateCcw };

/** Tab row for "Your orders": an icon and a label per tab, a short heavy bar under the one you are on. Scrolls sideways on phones. */
export default function OrderTabs({ active, counts }: { active: OrderTabKey; counts: Record<OrderTabKey, number> }) {
  return (
    <nav aria-label="Order status" className="no-scrollbar -mx-4 overflow-x-auto border-y border-dash-line bg-dash-surface px-4 shadow-dash-xs sm:mx-0 sm:rounded-2xl sm:border">
      <ul className="flex min-w-max gap-6">
        {ORDER_TABS.map((t) => {
          const Icon = ICON[t.key];
          const on = t.key === active;
          return (
            <li key={t.key}>
              <Link href={t.key === "all" ? "/account/orders" : `/account/orders?tab=${t.key}`} aria-current={on ? "page" : undefined} className={`flex flex-col items-center px-1 pb-0 pt-4 text-[15px] hover:text-dash-ink ${on ? "font-extrabold text-dash-ink" : "font-semibold text-dash-muted"}`}>
                <span className="flex items-center gap-2"><Icon size={18} aria-hidden="true" /> {t.label}<span className={`rounded-full px-1.5 text-[12px] font-bold ${on ? "bg-dash-accent-soft text-dash-accent" : "bg-dash-subtle text-dash-muted"}`}>{counts[t.key]}</span></span>
                <span className={`mt-3 h-1 w-9 rounded-full ${on ? "bg-dash-accent" : "bg-transparent"}`} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
