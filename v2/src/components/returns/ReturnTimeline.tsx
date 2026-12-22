import { STATUS_INFO, type ReturnStatusKey } from "@/lib/returns";

type Ev = { id?: number; status: string; actor: string; note: string | null; createdAt: Date };
const WHO: Record<string, string> = { customer: "Customer", seller: "Seller", admin: "Srizoni" };

/** Every step of a return, newest first, with who did it. */
export default function ReturnTimeline({ events }: { events: Ev[] }) {
  const list = [...events].reverse();
  return (
    <ol className="relative space-y-4 border-l-2 border-[#e5e7eb] pl-5" aria-label="Return history">
      {list.map((e, i) => (
        <li key={`${e.createdAt.toISOString()}-${i}`} className="relative">
          <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full ring-4 ring-white ${i === 0 ? "bg-srizoni-green" : "bg-[#cbd5e1]"}`} aria-hidden="true" />
          <p className="text-[14px] font-semibold text-srizoni-ink">{STATUS_INFO[e.status as ReturnStatusKey]?.label ?? e.status} <span className="text-[12px] font-normal text-srizoni-muted">· {WHO[e.actor] ?? e.actor}</span></p>
          {e.note ? <p className="mt-0.5 text-[13px] text-srizoni-muted">{e.note}</p> : null}
          <p className="text-[12px] text-srizoni-faint">{e.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" })}</p>
        </li>
      ))}
    </ol>
  );
}

const STEPS = ["Requested", "Seller decides", "Ship back", "Refund"] as const;
const AT: Record<string, number> = { requested: 0, rejected: 1, escalated: 1, approved: 2, shipped_back: 2, received: 3, refunded: 4, closed: -1 };

/** Four-step progress bar for the top of a return. */
export function ReturnSteps({ status, returnRequired = true }: { status: string; returnRequired?: boolean }) {
  const at = AT[status] ?? 0;
  const steps = returnRequired ? STEPS : (["Requested", "Seller decides", "Refund"] as const);
  const cur = returnRequired ? at : Math.min(at, 1) === at ? at : at - 1;
  return (
    <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }} aria-label="Return progress">
      {steps.map((s, i) => {
        const done = status !== "closed" && i < cur;
        const now = status !== "closed" && i === cur;
        return (
          <li key={s} className="relative text-center" aria-current={now ? "step" : undefined}>
            {i > 0 ? <span className={`absolute right-1/2 top-4 h-1 w-full ${done || now ? "bg-srizoni-green" : "bg-[#e5e7eb]"}`} aria-hidden="true" /> : null}
            <span className={`relative mx-auto grid h-8 w-8 place-items-center rounded-full text-[12px] font-extrabold ring-4 ring-white ${done ? "bg-srizoni-green text-white" : now ? "bg-srizoni-navy text-white" : "bg-srizoni-bg text-srizoni-faint"}`}>{done ? "✓" : i + 1}</span>
            <span className={`mt-1 block text-[11px] leading-tight sm:text-[12px] ${done || now ? "font-bold text-srizoni-ink" : "text-srizoni-muted"}`}>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}
