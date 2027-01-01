"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";
import { keyIds } from "@/lib/variant-key";

const field = "mt-1 h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent";
const lab = "block text-[13px] font-semibold text-dash-ink";
type Props = { api: "/api/admin/stock" | "/api/hub/stock"; hubId: number; productId: number; variantKey: string; max: number; hubs: { id: number; label: string }[] };

/** Correcting a count, or sending some of it to another hub. */
export default function StockRowActions({ api, hubId, productId, variantKey, max, hubs }: Props) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [way, setWay] = useState<"adjust" | "transfer" | null>(null);
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState("");
  const [note, setNote] = useState("");
  const others = hubs.filter((h) => h.id !== hubId);
  const [to, setTo] = useState(String(others[0]?.id ?? ""));
  const open = (w: typeof way) => { setWay(way === w ? null : w); setN(""); setNote(""); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body = way === "adjust" ? { action: "adjust", delta: Number(n), note } : { action: "transfer", quantity: Number(n), toHubId: Number(to), note: note || undefined };
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hubId, productId, variantIds: keyIds(variantKey), ...body }) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) { router.refresh(); return show(data?.error ?? "Could not save", "error"); }
    show("Saved");
    setWay(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => open("adjust")} aria-expanded={way === "adjust"} className={btn("secondary", "sm")}>Correct count</button>
        {others.length ? <button type="button" onClick={() => open("transfer")} aria-expanded={way === "transfer"} className={btn("secondary", "sm")}>Send to another hub</button> : null}
      </div>
      {way ? (
        <form onSubmit={save} className="mt-3 grid gap-3 rounded-xl bg-dash-subtle p-3 sm:grid-cols-2">
          {way === "adjust" ? (
            <>
              <label className={lab}>Change (use - to take out)<input className={field} type="number" step="1" min={-max} value={n} onChange={(e) => setN(e.target.value)} required placeholder="-1" /></label>
              <label className={lab}>Why<input className={field} value={note} onChange={(e) => setNote(e.target.value)} required minLength={3} maxLength={200} placeholder="One damaged" /></label>
            </>
          ) : (
            <>
              <label className={lab}>Send to<select className={field} value={to} onChange={(e) => setTo(e.target.value)} required>{others.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
              <label className={lab}>How many<input className={field} type="number" step="1" min="1" max={max} value={n} onChange={(e) => setN(e.target.value)} required /></label>
            </>
          )}
          <div className="sm:col-span-2"><button type="submit" disabled={busy} className={btn("primary", "sm")}>Save</button></div>
        </form>
      ) : null}
    </div>
  );
}
