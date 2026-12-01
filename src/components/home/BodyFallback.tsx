import { DISEASE_COLORS } from "@/lib/colors";
import { ORGANS } from "./bodyLayout";

const H = 420;
const W = 380;
const CX = W / 2;

/** Lightweight SVG body with the same organ glows: Suspense fallback, mobile fallback and WebGL-less fallback. */
export function BodyFallback({ loading = false }: { loading?: boolean }) {
  const limb = (x1: number, y1: number, x2: number, y2: number, w: number) => ({ x1, y1, x2, y2, strokeWidth: w });
  const parts = [
    limb(CX - 70, 128, CX - 159, 212, 22),
    limb(CX + 70, 128, CX + 159, 212, 22),
    limb(CX - 17, 232, CX - 21, 398, 32),
    limb(CX + 17, 232, CX + 21, 398, 32),
  ];
  return (
    <div className="absolute inset-0" role="img" aria-label="Stylized human body with glowing organs">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute left-1/2 top-[12.5%] h-[75%] w-auto -translate-x-1/2 overflow-visible" focusable="false">
        <defs>
          {ORGANS.map((o) => (
            <radialGradient id={`g-${o.disease}`} key={o.disease}>
              <stop offset="0%" stopColor={DISEASE_COLORS[o.disease].base} stopOpacity="0.85" />
              <stop offset="100%" stopColor={DISEASE_COLORS[o.disease].base} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <g stroke="#9DBEF5" strokeLinecap="round" strokeLinejoin="round" fill="#DCEAFF" opacity={loading ? 0.7 : 1}>
          {parts.map((p, i) => (
            <line key={i} {...p} strokeWidth={p.strokeWidth + 4} />
          ))}
          <circle cx={CX} cy={48} r={48} strokeWidth={2} />
          <rect x={CX - 12} y={92} width={24} height={26} strokeWidth={2} />
          <path d={`M${CX - 80} 120 L${CX + 80} 120 L${CX + 38} 232 L${CX - 38} 232 Z`} strokeWidth={6} />
        </g>
        <g stroke="none">
          {parts.map((p, i) => (
            <line key={i} {...p} stroke="#DCEAFF" />
          ))}
        </g>
        {ORGANS.map((o, i) => {
          const x = CX + o.pos[0] * H;
          const y = (1 - o.pos[1]) * H;
          const r = Math.max(o.size[0], o.size[1]) * H;
          return (
            <g key={o.disease} transform={`translate(${x} ${y})`}>
              <circle r={r * 2.6} fill={`url(#g-${o.disease})`} style={{ transformOrigin: "center", animation: `glow-pulse ${2.6 + (i % 3) * 0.4}s ease-in-out ${i * 0.2}s infinite` }} />
              <ellipse rx={o.size[0] * H} ry={o.size[1] * H} fill={DISEASE_COLORS[o.disease].base} opacity="0.95" />
            </g>
          );
        })}
      </svg>
      {loading && <div className="skeleton absolute inset-x-[18%] bottom-[8%] h-3 opacity-80" aria-hidden="true" />}
    </div>
  );
}
