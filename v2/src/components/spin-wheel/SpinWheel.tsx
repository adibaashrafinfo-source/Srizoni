import { SPIN_PRIZES } from "@/lib/spin-wheel";

/** The wheel itself, as SVG so it stays sharp on every screen. `rotation` (degrees) is set by the popup. */
export default function SpinWheel({ rotation, durationMs }: { rotation: number; durationMs: number }) {
  const n = SPIN_PRIZES.length;
  const seg = 360 / n;
  const pt = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      {/* Pointer at the top */}
      <svg viewBox="0 0 24 28" className="absolute left-1/2 top-[-6px] z-10 h-7 w-6 -translate-x-1/2 drop-shadow" aria-hidden="true"><path d="M12 28 0 0h24z" className="fill-srizoni-ink" /></svg>
      <svg
        viewBox="-100 -100 200 200"
        className="h-full w-full rounded-full shadow-lg"
        style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${durationMs}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)` }}
        role="img"
        aria-label={`Prize wheel: ${SPIN_PRIZES.map((p) => p.label).join(", ")}`}
      >
        <circle r="99" className="fill-white" />
        {SPIN_PRIZES.map((p, i) => {
          const [x1, y1] = pt(i * seg, 94);
          const [x2, y2] = pt((i + 1) * seg, 94);
          const mid = i * seg + seg / 2;
          return (
            <g key={p.key}>
              <path d={`M0 0 L${x1} ${y1} A94 94 0 0 1 ${x2} ${y2} Z`} className={`${p.fill} stroke-white`} strokeWidth="1.5" />
              <text transform={mid > 180 ? `rotate(${mid + 90}) translate(-56 0)` : `rotate(${mid - 90}) translate(56 0)`} className={`${p.text} text-[11px] font-extrabold`} textAnchor="middle" dominantBaseline="middle">
                {p.label}
              </text>
            </g>
          );
        })}
        <circle r="18" className="fill-srizoni-ink stroke-white" strokeWidth="3" />
        <text className="fill-white text-[9px] font-extrabold" textAnchor="middle" dominantBaseline="middle">SPIN</text>
      </svg>
    </div>
  );
}
