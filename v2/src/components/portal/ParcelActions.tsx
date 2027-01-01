"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";
import type { ParcelMethod, ParcelStatus } from "@/lib/delivery";

type Courier = { id: "steadfast" | "pathao" | "redx"; name: string };
type Area = { id: number; name: string };
export type Role = "seller" | "admin" | "hub";

type Hub = { id: number; label: string; dhaka: boolean };
type Props = { id: number; role: Role; status: ParcelStatus; method: ParcelMethod; hubId: number | null; courier: string | null; trackingNumber: string | null; dhakaOnly: boolean; cashDue: boolean; hubs: Hub[]; myHub?: number; district?: string; couriers?: Courier[]; booked?: boolean; bookingOpen?: boolean; stockHubs?: Hub[] };
const field = "mt-1 h-10 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[13px] outline-none focus:border-dash-accent max-sm:h-11";
const lab = "block text-[12px] font-semibold text-dash-muted";

/** The next step for one parcel. The server checks every rule again; this only offers what can be done now. */
export default function ParcelActions({ id, role, status, method, hubId, courier, trackingNumber, dhakaOnly, cashDue, hubs, myHub, district, couriers = [], booked, bookingOpen, stockHubs = [] }: Props) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [way, setWay] = useState<"hub" | "self" | "edit" | "move" | "book" | "stock" | null>(null);
  const usable = dhakaOnly && role === "seller" ? hubs.filter((h) => h.dhaka) : hubs;
  const [hub, setHub] = useState(String(hubId ?? usable[0]?.id ?? ""));
  const [name, setName] = useState(courier ?? "");
  const [num, setNum] = useState(trackingNumber ?? "");
  const [provider, setProvider] = useState<Courier["id"]>(couriers[0]?.id ?? "steadfast");
  const [weight, setWeight] = useState("0.5");
  const [areaQ, setAreaQ] = useState(district ?? "");
  const [areas, setAreas] = useState<Area[] | null>(null);
  const [area, setArea] = useState("");
  const [stockHub, setStockHub] = useState(String(stockHubs[0]?.id ?? ""));

  async function findAreas() {
    setBusy(true);
    const res = await fetch(`/api/courier/redx-areas?q=${encodeURIComponent(areaQ)}`).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { areas?: Area[]; error?: string } | null;
    if (!res?.ok || !data?.areas) return show(data?.error ?? "Could not get the areas", "error");
    setAreas(data.areas);
    setArea(String(data.areas[0]?.id ?? ""));
  }

  async function send(body: object) {
    setBusy(true);
    const res = await fetch(`/api/${role}/shipments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string; message?: string } | null;
    if (!res?.ok) { router.refresh(); return show(data?.error ?? "Update failed", "error"); }
    show(data?.message ?? "Saved");
    setWay(null);
    router.refresh();
  }

  const open = (w: NonNullable<typeof way>) => setWay((x) => (x === w ? null : w));
  const before = status === "pending" || status === "to_hub";
  const team = role !== "seller"; // admins and hub staff
  const canEdit = status === "dispatched" && (role === "admin" || (role === "seller" ? method === "seller" : method === "hub"));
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
        {before && team ? <>
          <button type="button" onClick={() => open("hub")} aria-expanded={way === "hub"} className={btn("accent", "sm")}>Receive at hub</button>
          {status === "pending" && stockHubs.length ? <button type="button" onClick={() => open("stock")} aria-expanded={way === "stock"} className={btn("primary", "sm")}>Pack from stock</button> : null}
          {dhakaOnly || role !== "admin" ? null : <button type="button" onClick={() => open("self")} aria-expanded={way === "self"} className={btn("secondary", "sm")}>Seller sent it</button>}
        </> : null}
        {status === "at_hub" && team ? <>
          {couriers.length && !bookingOpen ? <button type="button" onClick={() => open("book")} aria-expanded={way === "book"} className={btn("accent", "sm")}>Book courier</button> : null}
          <button type="button" onClick={() => open("edit")} aria-expanded={way === "edit"} className={btn(couriers.length && !bookingOpen ? "secondary" : "accent", "sm")}>{couriers.length ? "Enter courier by hand" : "Hand to courier"}</button>
          {bookingOpen ? <button type="button" disabled={busy} onClick={() => send({ action: "clear_booking" })} className={btn("secondary", "sm")}>Clear unfinished booking</button> : <button type="button" onClick={() => open("move")} aria-expanded={way === "move"} className={btn("secondary", "sm")}>Move to another hub</button>}
        </> : null}
        {status === "dispatched" && team && booked ? <button type="button" disabled={busy} onClick={() => send({ action: "refresh" })} className={btn("secondary", "sm")}>Check courier status</button> : null}
        {status === "dispatched" && role === "admin" ? <button type="button" disabled={busy} onClick={() => send({ action: "delivered" })} className={btn("accent", "sm")}>Mark delivered</button> : null}
        {canEdit ? <button type="button" onClick={() => open("edit")} aria-expanded={way === "edit"} className={btn("secondary", "sm")}>Edit tracking</button> : null}
        {cashDue && role === "admin" ? <button type="button" disabled={busy} onClick={() => send({ action: "cash_received" })} className={btn("primary", "sm")}>Cash received</button> : null}
      </div>
      {way === "hub" && before ? form(() => (role === "seller" ? { action: "to_hub", hubId: Number(hub) } : { action: "receive", hubId: Number(myHub ?? hub) }), role === "seller" ? "Confirm hub" : "Confirm received", role === "hub" ? <p className="text-[13px]">Count it in at your hub?</p> : hubSelect(role === "seller" ? "Which hub will you take it to?" : "Which hub received it?", usable)) : null}
      {way === "self" && before ? form(() => ({ action: "self_ship", courier: name, trackingNumber: num }), "Save and mark sent", courierFields(true)) : null}
      {way === "stock" && status === "pending" ? form(() => ({ action: "from_stock", hubId: Number(stockHub) }), "Pack it", (
        <label className={lab}>Take the goods from the stock of
          <select className={field} value={stockHub} onChange={(e) => setStockHub(e.target.value)} required>{stockHubs.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</select>
        </label>
      )) : null}
      {way === "book" && status === "at_hub" ? form(() => ({ action: "book", provider, weightKg: Number(weight) || 0.5, ...(provider === "redx" ? { areaId: Number(area) || undefined, areaName: areas?.find((a) => String(a.id) === area)?.name.split(",")[0] } : {}) }), "Book now", (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={lab}>Courier company<select className={field} value={provider} onChange={(e) => setProvider(e.target.value as Courier["id"])}>{couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className={lab}>Weight (kg)<input className={field} type="number" step="0.1" min="0.1" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} required /></label>
          </div>
          {provider === "redx" ? (
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_1.4fr] sm:items-end">
              <label className={lab}>Find area<input className={field} value={areaQ} onChange={(e) => setAreaQ(e.target.value)} /></label>
              <button type="button" disabled={busy} onClick={findAreas} className={btn("secondary", "sm")}>Search</button>
              <label className={lab}>RedX delivery area<select className={field} value={area} onChange={(e) => setArea(e.target.value)} required>{areas?.length ? areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>) : <option value="">{areas ? "No area found" : "Search first"}</option>}</select></label>
            </div>
          ) : null}
        </>
      )) : null}
      {way === "move" && status === "at_hub" ? form(() => ({ action: "move", hubId: Number(hub) }), "Move parcel", hubSelect("Send it on to", hubs.filter((h) => h.id !== hubId))) : null}
      {way === "edit" && status === "at_hub" ? form(() => ({ action: "dispatch", courier: name, trackingNumber: num }), "Hand over", courierFields(false)) : null}
      {way === "edit" && canEdit ? form(() => ({ action: "tracking", courier: name, trackingNumber: num }), "Save tracking", courierFields(method === "seller")) : null}
    </div>
  );
}
