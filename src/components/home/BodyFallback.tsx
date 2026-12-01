import type { DiseaseId } from "@/lib/ids";
import { DISEASE_COLORS } from "@/lib/colors";
import { ORGANS } from "./bodyLayout";

const H = 420;
const W = 380;
const CX = W / 2;

/** Detailed lightweight human body. It is used for reduced-motion, mobile and WebGL-less devices. */
export function BodyFallback({ loading = false, activeDisease }: { loading?: boolean; activeDisease?: DiseaseId }) {
  return (
    <div className="absolute inset-0" role="img" aria-label="Stylized human body with highlighted anatomical regions">
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute left-1/2 top-[5%] h-[90%] w-auto -translate-x-1/2 overflow-visible" focusable="false">
        <defs>
          {ORGANS.map((o) => (
            <radialGradient id={`g-${o.disease}`} key={o.disease}>
              <stop offset="0%" stopColor={DISEASE_COLORS[o.disease].base} stopOpacity="0.95" />
              <stop offset="58%" stopColor={DISEASE_COLORS[o.disease].base} stopOpacity="0.42" />
              <stop offset="100%" stopColor={DISEASE_COLORS[o.disease].base} stopOpacity="0" />
            </radialGradient>
          ))}
          <linearGradient id="body-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8FBFF" stopOpacity="0.96" />
            <stop offset="58%" stopColor="#E0EEFF" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#BFD8FF" stopOpacity="0.72" />
          </linearGradient>
          <filter id="body-shadow" x="-40%" y="-20%" width="180%" height="150%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        <ellipse cx={CX} cy="390" rx="112" ry="14" fill="#2563EB" opacity="0.08" filter="url(#body-shadow)" />

        <g fill="url(#body-glass)" stroke="#86B4F5" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx={CX} cy="48" rx="43" ry="54" strokeWidth="2" />
          <path d={`M${CX - 18} 92 C${CX - 20} 108 ${CX - 27} 116 ${CX - 40} 122 L${CX - 87} 139 C${CX - 117} 151 ${CX - 151} 182 ${CX - 160} 220`} strokeWidth="17" />
          <path d={`M${CX + 18} 92 C${CX + 20} 108 ${CX + 27} 116 ${CX + 40} 122 L${CX + 87} 139 C${CX + 117} 151 ${CX + 151} 182 ${CX + 160} 220`} strokeWidth="17" />
          <path d={`M${CX - 40} 122 C${CX - 76} 130 ${CX - 91} 151 ${CX - 84} 192 L${CX - 54} 247 C${CX - 40} 267 ${CX - 30} 292 ${CX - 25} 322 L${CX - 28} 382`} strokeWidth="25" />
          <path d={`M${CX + 40} 122 C${CX + 76} 130 ${CX + 91} 151 ${CX + 84} 192 L${CX + 54} 247 C${CX + 40} 267 ${CX + 30} 292 ${CX + 25} 322 L${CX + 28} 382`} strokeWidth="25" />
          <path d={`M${CX - 40} 118 C${CX - 23} 108 ${CX + 23} 108 ${CX + 40} 118 L${CX + 70} 174 C${CX + 73} 205 ${CX + 57} 238 ${CX + 42} 258 C${CX + 23} 276 ${CX - 23} 276 ${CX - 42} 258 C${CX - 57} 238 ${CX - 73} 205 ${CX - 70} 174 Z`} strokeWidth="3" />
          <ellipse cx={CX - 29} cy="388" rx="34" ry="9" strokeWidth="2" />
          <ellipse cx={CX + 29} cy="388" rx="34" ry="9" strokeWidth="2" />
        </g>

        <g fill="none" stroke="#A8C8F7" strokeWidth="1.2" opacity="0.82">
          <path d={`M${CX} 105 C${CX - 5} 145 ${CX - 4} 205 ${CX} 266`} />
          <path d={`M${CX - 55} 164 C${CX - 28} 176 ${CX - 18} 178 ${CX} 180 C${CX + 18} 178 ${CX + 28} 176 ${CX + 55} 164`} />
          <path d={`M${CX - 62} 220 C${CX - 34} 230 ${CX - 20} 232 ${CX} 232 C${CX + 20} 232 ${CX + 34} 230 ${CX + 62} 220`} />
          <path d={`M${CX - 24} 12 C${CX - 17} 7 ${CX - 8} 4 ${CX} 4 C${CX + 8} 4 ${CX + 17} 7 ${CX + 24} 12`} />
        </g>

        <g stroke="#FFFFFF" strokeWidth="1.5" fill="#F8FBFF" opacity="0.7">
          <circle cx={CX - 14} cy="43" r="3" />
          <circle cx={CX + 14} cy="43" r="3" />
          <path d={`M${CX - 8} 72 Q${CX} 78 ${CX + 8} 72`} />
        </g>

        {ORGANS.map((o) => {
          const x = CX + o.pos[0] * H;
          const y = (1 - o.pos[1]) * H;
          const r = Math.max(o.size[0], o.size[1]) * H;
          const active = !activeDisease || activeDisease === o.disease;
          return (
            <g key={o.disease} transform={`translate(${x} ${y})`} opacity={active ? 1 : 0.42}>
              <circle r={r * 3.1} fill={`url(#g-${o.disease})`} style={{ animation: `glow-pulse ${2.6 + (ORGANS.indexOf(o) % 3) * 0.45}s ease-in-out ${ORGANS.indexOf(o) * 0.16}s infinite` }} />
              {o.disease === "pneumonia" || o.disease === "covid-19" ? (
                <ellipse rx={r * 0.72} ry={r * 1.25} fill={DISEASE_COLORS[o.disease].base} opacity={active ? 0.9 : 0.3} />
              ) : (
                <ellipse rx={Math.max(r * 0.75, 5)} ry={Math.max(r * 0.58, 4)} fill={DISEASE_COLORS[o.disease].base} opacity={active ? 0.92 : 0.28} />
              )}
            </g>
          );
        })}

        {loading && <rect x="80" y="305" width="220" height="8" rx="4" className="skeleton" />}
      </svg>
    </div>
  );
}
