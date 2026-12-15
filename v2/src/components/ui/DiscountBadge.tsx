export default function DiscountBadge({ percent }: { percent: number }) {
  if (percent <= 0) return null;
  return <span className="rounded-full bg-srizoni-orange px-2 py-0.5 text-[11px] font-bold text-white">-{percent}%</span>;
}
