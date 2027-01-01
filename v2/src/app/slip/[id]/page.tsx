import { notFound, redirect } from "next/navigation";
import PrintButton from "@/components/portal/PrintButton";
import { isDemo } from "@/lib/demo/mode";
import { requireHub, requireSeller, requireUser } from "@/lib/guard";
import { db } from "@/lib/db";
import { parcelAmount } from "@/lib/delivery";
import { parcelInclude } from "@/lib/shipments";
import { lineOptions } from "@/lib/variant-key";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Parcel slip", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
type Address = { fullName?: string; phone?: string; address?: string; district?: string; division?: string };

/** The paper that goes on a parcel: who it is for, what is inside and what to collect. */
export default async function Slip({ params }: { params: { id: string } }) {
  const user = isDemo ? { role: "admin" } : await requireUser();
  // A seller prints only their own parcels, hub staff only those of their hub; admins print any.
  let scope: { sellerId?: number; hubId?: number } = {};
  if (user.role === "seller") scope = { sellerId: (await requireSeller()).seller.id };
  else if (user.role === "hub_staff") scope = { hubId: (await requireHub()).hub.id };
  else if (user.role !== "admin") redirect("/");
  const p = await db.shipment.findFirst({ where: { id: Number(params.id) || -1, ...scope }, include: parcelInclude });
  if (!p) notFound();
  const a = (p.order.shippingAddress ?? {}) as Address;
  const ids = p.order.shipments.map((s) => s.id);
  const amount = parcelAmount(p.order, p.items, ids[0] === p.id);
  const cod = p.order.paymentMethod === "cod";
  const box = "border border-black p-3";
  return (
    <main id="main" className="mx-auto max-w-[640px] bg-white p-4 text-[13px] text-black">
      <div className="mb-3 flex justify-end"><PrintButton /></div>
      <div className="flex items-end justify-between gap-3 border-b-2 border-black pb-2">
        <div><p className="text-[20px] font-extrabold">Srizoni.com</p><p>Parcel slip</p></div>
        <div className="text-right"><h1 className="font-mono text-[18px] font-extrabold">{p.order.orderNumber}</h1><p>Parcel {ids.indexOf(p.id) + 1} of {ids.length} · {p.order.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</p></div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className={box}><p className="font-bold">Deliver to</p><p className="text-[15px] font-extrabold">{a.fullName}</p><p>{a.phone}</p><p>{[a.address, a.district, a.division].filter(Boolean).join(", ")}</p></div>
        <div className={box}><p className="font-bold">From</p><p>{p.seller.shopName}</p>{p.hub ? <p className="mt-1">Via {p.hub.name}<br />{p.hub.address}</p> : null}{p.courier ? <p className="mt-1">{p.courier} <b className="font-mono">{p.trackingNumber}</b></p> : null}</div>
      </div>
      <table className="mt-3 w-full border-collapse">
        <thead><tr><th className="border border-black p-2 text-left">Item</th><th className="border border-black p-2 text-right">Qty</th><th className="border border-black p-2 text-right">Amount</th></tr></thead>
        <tbody>{p.items.map((i, k) => <tr key={k}><td className="border border-black p-2">{i.product.title}{lineOptions(i) ? ` (${lineOptions(i)})` : ""}</td><td className="border border-black p-2 text-right">{i.quantity}</td><td className="border border-black p-2 text-right">{formatPrice(Number(i.totalPrice))}</td></tr>)}</tbody>
      </table>
      <div className={`${box} mt-3 flex items-center justify-between`}>
        <p className="text-[15px] font-bold">{cod ? "Collect on delivery" : p.order.paymentStatus === "paid" ? "Already paid: collect nothing" : "Payment not confirmed: do not send"}</p>
        <p className="text-[22px] font-extrabold">{formatPrice(cod ? amount : 0)}</p>
      </div>
      {cod && ids[0] === p.id ? <p className="mt-1">The order&apos;s delivery fee and discount are counted on this parcel.</p> : null}
    </main>
  );
}
