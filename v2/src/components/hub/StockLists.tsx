import Image from "next/image";
import { Boxes } from "lucide-react";
import StockRowActions from "@/components/hub/StockRowActions";
import { EmptyState } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";
import type { MoveRow, StockRow } from "@/lib/hub-stock-view";

const WHY: Record<string, string> = { received: "Came in", released: "Packed into an order", returned: "Put back (order cancelled)", moved_out: "Sent to another hub", moved_in: "Arrived from another hub", adjusted: "Count corrected" };
const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });

/** What is on the shelves. With `api`, each line can be corrected or moved. */
export function StockList({ rows, api, hubs = [], empty }: { rows: StockRow[]; api?: "/api/admin/stock" | "/api/hub/stock"; hubs?: { id: number; label: string }[]; empty: string }) {
  if (!rows.length) return <div className={card}><EmptyState icon={Boxes} title="No stock here" text={empty} /></div>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={`${r.hubId}-${r.productId}-${r.variantKey}`} className={`${card} p-4`}>
          <div className="flex items-start gap-3">
            {r.image ? <Image src={r.image} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-12 shrink-0 rounded-lg bg-dash-subtle" aria-hidden="true" />}
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold">{r.title}{r.variant ? ` (${r.variant})` : ""}</p>
              <p className="text-[12px] text-dash-muted">{r.shop} · {r.hubName}</p>
            </div>
            <p className="shrink-0 text-right"><span className="text-[22px] font-extrabold tabular-nums">{r.quantity}</span><span className="block text-[11px] text-dash-muted">in stock</span></p>
          </div>
          {api ? <div className="mt-3"><StockRowActions key={r.quantity} api={api} hubId={r.hubId} productId={r.productId} variantKey={r.variantKey} max={r.quantity} hubs={hubs} /></div> : null}
        </li>
      ))}
    </ul>
  );
}

/** The ledger: the last changes, newest first. */
export function StockHistory({ moves }: { moves: MoveRow[] }) {
  if (!moves.length) return null;
  return (
    <section className={`${card} p-4`} aria-labelledby="stock-history">
      <h2 id="stock-history" className="text-[16px] font-bold">Recent changes</h2>
      <ul className="mt-2 divide-y divide-dash-line">
        {moves.map((m) => (
          <li key={m.id} className="flex items-start gap-3 py-2.5 text-[13px]">
            <span className={`w-12 shrink-0 text-right font-extrabold tabular-nums ${m.delta > 0 ? "text-dash-success" : "text-dash-danger"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{m.title}{m.variant ? ` (${m.variant})` : ""}</span>
              <span className="block text-dash-muted">{WHY[m.reason]}{m.note ? ` · ${m.note}` : ""} · {m.hubName} · {m.actor} · {when(m.createdAt)}</span>
            </span>
            <span className="shrink-0 text-dash-muted">left {m.balance}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
