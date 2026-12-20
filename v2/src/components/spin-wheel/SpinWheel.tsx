import { SPIN_PRIZES } from "@/lib/spin-wheel";

const BULBS = 20;

/** The wheel, drawn as SVG so it stays sharp on every screen: a gold rim with light bulbs, glossy slices and a gold hub. */
export default function SpinWheel({ rotation, durationMs, spinning }: { rotation: number; durationMs: number; spinning: boolean }) {
  const n = SPIN_PRIZES.length;
  const seg = 360 / n;
  const pt = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px]">
      <div className="spin-glow absolute -inset-8 rounded-full" aria-hidden="true" />
      {/* Pointer: a gold pin that points down onto the wheel */}
      <svg viewBox="0 0 40 46" className="absolute left-1/2 top-[-10px] z-10 h-10 w-9 -translate-x-1/2 drop-shadow-lg" aria-hidden="true">
        <defs><linearGradient id="pin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="stop-hub-1" /><stop offset="0.35" className="stop-gold-1" /><stop offset="1" className="stop-gold-3" /></linearGradient></defs>
        <path d="M20 45 5 20a16 16 0 1 1 30 0z" fill="url(#pin)" className="stroke-white" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="20" cy="15" r="5.5" className="fill-srizoni-navy-dark" />
      </svg>
      <svg
        viewBox="-104 -104 208 208"
        className="relative h-full w-full drop-shadow-2xl"
        style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${durationMs}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)` }}
        role="img"
        aria-label={`Prize wheel: ${SPIN_PRIZES.map((p) => p.label).join(", ")}`}
      >
        <defs>
          <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="stop-gold-1" /><stop offset="0.5" className="stop-gold-2" /><stop offset="1" className="stop-gold-3" /></linearGradient>
          <radialGradient id="gloss" cx="0.5" cy="0.5" r="0.5"><stop offset="0.55" stopColor="transparent" stopOpacity="0" /><stop offset="1" className="stop-dark" stopOpacity="0.45" /></radialGradient>
          <radialGradient id="hub" cx="0.35" cy="0.3" r="0.8"><stop offset="0" className="stop-hub-1" /><stop offset="0.45" className="stop-hub-2" /><stop offset="1" className="stop-gold-3" /></radialGradient>
        </defs>
        <circle r="103" fill="url(#rim)" />
        <circle r="91" className="fill-srizoni-navy-dark" />
        {Array.from({ length: BULBS }, (_, i) => { const [x, y] = pt((i * 360) / BULBS, 97); return <circle key={i} cx={x} cy={y} r="2.6" className={`${i % 2 ? "fill-white" : "fill-srizoni-gold"} ${spinning ? (i % 2 ? "spin-bulb-a" : "spin-bulb-b") : ""}`} />; })}
        {SPIN_PRIZES.map((p, i) => {
          const [x1, y1] = pt(i * seg, 87);
          const [x2, y2] = pt((i + 1) * seg, 87);
          return <path key={p.key} d={`M0 0 L${x1} ${y1} A87 87 0 0 1 ${x2} ${y2} Z`} className={`${p.fill} stroke-white/70`} strokeWidth="1" />;
        })}
        <circle r="87" fill="url(#gloss)" pointerEvents="none" />
        {SPIN_PRIZES.map((p, i) => {
          const mid = i * seg + seg / 2;
          return (
            <text key={p.key} transform={mid > 180 ? `rotate(${mid + 90}) translate(-59 0)` : `rotate(${mid - 90}) translate(59 0)`} className={`${p.text} ${p.label.length > 8 ? "text-[9.5px]" : "text-[11px]"} font-extrabold`} textAnchor="middle" dominantBaseline="middle" style={{ letterSpacing: "0.02em" }}>
              {p.label}
            </text>
          );
        })}
        <circle r="22" fill="url(#hub)" className="stroke-white" strokeWidth="3" />
        <circle r="15" className="fill-srizoni-navy-dark" />
        <path d="m0-8 2.4 5.2 5.6.7-4.1 3.9 1.1 5.6L0 4.6-5 7.4l1.1-5.6L-8-2.1l5.6-.7z" className="fill-srizoni-gold" />
      </svg>
    </div>
  );
}
