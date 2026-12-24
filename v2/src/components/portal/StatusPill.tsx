/** Coloured order-status label (text colour on a light tint, all AA on white). */
const STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-sky-100 text-sky-900",
  processing: "bg-indigo-100 text-indigo-900",
  shipped: "bg-blue-100 text-blue-900",
  delivered: "bg-green-100 text-green-900",
  cancelled: "bg-gray-200 text-gray-800",
  returned: "bg-pink-100 text-pink-900",
};
const DOT: Record<string, string> = { pending: "bg-amber-500", confirmed: "bg-sky-500", processing: "bg-indigo-500", shipped: "bg-blue-600", delivered: "bg-green-600", cancelled: "bg-gray-500", returned: "bg-pink-600" };

export default function StatusPill({ status }: { status: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${STYLE[status] ?? "bg-srizoni-bg text-srizoni-ink"}`}><span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOT[status] ?? "bg-gray-400"}`} />{status}</span>;
}
