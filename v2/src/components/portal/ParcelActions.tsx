"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";
import type { ParcelMethod, ParcelStatus } from "@/lib/delivery";

type Hub = { id: number; label: string; dhaka: boolean };
type Props = { id: number; role: "seller" | "admin"; status: ParcelStatus; method: ParcelMethod; hubId: number | null; courier: string | null; trackingNumber: string | null; dhakaOnly: boolean; cashDue: boolean; hubs: Hub[] };
const field = "mt-1 h-10 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[13px] outline-none focus:border-dash-accent max-sm:h-11";
const lab = "block text-[12px] font-semibold text-dash-muted";

/** The next step for one parcel. The server checks every rule again; this only offers what can be done now. */
export default function ParcelActions({ id, role, status, method, hubId, courier, trackingNumber, dhakaOnly, cashDue, hubs }: Props) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [way, setWay] = useState<"hub" | "self" | "edit" | "move" | null>(null);
  const usable = dhakaOnly && role === "seller" ? hubs.filter((h) => h.dhaka) : hubs;
  const [hub, setHub] = useState(String(hubId ?? usable[0]?.id ?? ""));
  const [name, setName] = useState(courier ?? "");
  const [num, setNum] = useState(trackingNumber ?? "");

  async function send(body: object) {
    setBusy(true);
    const res = await fetch(`/api/${role}/shipments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) return show(data?.error ?? "Update failed", "error");
    show("Saved");
    setWay(null);
    router.refresh();
  }

  const open = (w: NonNullable<typeof way>) => setWay((x) => (x === w ? null : w));
  const before = status === "pending" || status === "to_hub";
  const canEdit = status === "dispatched" && (role === "admin" || method === "seller");
  const hubSelect = (label: string, list: Hub[]) => (
    <label className={lab}>{label}
      <select className={field} value={hub} onChange={(e) => setHub(e.target.value)} required>
        {list.length === 0 ? <option value="">No hub is open yet</option> : list.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
      </select>
    </label>
  );
  const courierFields = (numberNeeded: boolean) => (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className={lab}>Courier<input className={field} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} placeholder="Pathao, Steadfast, RedX…" /></label>
      <label className={lab}>Tracking number{numberNeeded ? "" : " (if any)"}<input className={field} value={num} onChange={(e) => setNum(e.target.value)} required={numberNeeded} minLength={numberNeeded ? 3 : undefined} maxLength={60} /></label>
    </div>
  );
  const form = (submit: () => object, label: string, children: React.ReactNode) => (
    <form onSubmit={(e) => { e.preventDefault(); send(submit()); }} className="space-y-2 rounded-xl bg-dash-subtle p-3">
      {children}
      <button disabled={busy} className={btn("accent", "sm")}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {before && role === "seller" ? <>
          <button type="button" onClick={() => open("hub")} aria-expanded={way === "hub"} className={btn("accent", "sm")}>{status === "to_hub" ? "Change hub" : "Drop at a Srizoni hub"}</button>
          {dhakaOnly ? null : <button type="button" onClick={() => open("self")} aria-expanded={way === "self"} className={btn("secondary", "sm")}>Send with my own courier</button>}
        </> : null}
        {before && role === "admin" ? <>
          <button type="button" onClick={() => open("hub")} aria-expanded={way === "hub"} className={btn("accent", "sm")}>Receive at hub</button>
          {dhakaOnly ? null : <button type="button" onClick={() => open("self")} aria-expanded={way === "self"} className={btn("secondary", "sm")}>Seller sent it</button>}
        </> : null}
        {status === "at_hub" && role === "admin" ? <>
          <button type="button" onClick={() => open("edit")} aria-expanded={way === "edit"} className={btn("accent", "sm")}>Hand to courier</button>
          <button type="button" onClick={() => open("move")} aria-expanded={way === "move"} className={btn("secondary", "sm")}>Move to another hub</button>
        </> : null}
        {status === "dispatched" && role === "admin" ? <button type="button" disabled={busy} onClick={() => send({ action: "delivered" })} className={btn("accent", "sm")}>Mark delivered</button> : null}
        {canEdit ? <button type="button" onClick={() => open("edit")} aria-expanded={way === "edit"} className={btn("secondary", "sm")}>Edit tracking</button> : null}
        {cashDue && role === "admin" ? <button type="button" disabled={busy} onClick={() => send({ action: "cash_received" })} className={btn("primary", "sm")}>Cash received</button> : null}
      </div>
      {way === "hub" && before ? form(() => (role === "seller" ? { action: "to_hub", hubId: Number(hub) } : { action: "receive", hubId: Number(hub) }), role === "seller" ? "Confirm hub" : "Confirm received", hubSelect(role === "seller" ? "Which hub will you take it to?" : "Which hub received it?", usable)) : null}
      {way === "self" && before ? form(() => ({ action: "self_ship", courier: name, trackingNumber: num }), "Save and mark sent", courierFields(true)) : null}
      {way === "move" && status === "at_hub" ? form(() => ({ action: "move", hubId: Number(hub) }), "Move parcel", hubSelect("Send it on to", hubs.filter((h) => h.id !== hubId))) : null}
      {way === "edit" && status === "at_hub" ? form(() => ({ action: "dispatch", courier: name, trackingNumber: num }), "Hand over", courierFields(false)) : null}
      {way === "edit" && canEdit ? form(() => ({ action: "tracking", courier: name, trackingNumber: num }), "Save tracking", courierFields(method === "seller")) : null}
    </div>
  );
}
