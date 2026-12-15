"use client";
import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const pad = (n: number) => String(n).padStart(2, "0");

export default function CountdownTimer({ endTime }: { endTime: string }) {
  const end = new Date(endTime).getTime();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(end - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end]);

  if (left === null) return <span className="inline-block h-5 w-[92px]" aria-hidden />;
  if (left <= 0) return <span className="text-xs font-bold text-srizoni-faint">Ended</span>;
  const { h, m, s } = parts(left);
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[12px] font-bold" aria-label={`Ends in ${h} hours ${m} minutes ${s} seconds`}>
      {[pad(h), pad(m), pad(s)].map((v, i) => (
        <span key={i} className="rounded bg-srizoni-navy px-1.5 py-0.5 text-white">{v}</span>
      ))}
    </span>
  );
}
