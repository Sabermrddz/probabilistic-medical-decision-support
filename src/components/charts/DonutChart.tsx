"use client";

import { motion } from "framer-motion";
import { DiseaseHint } from "@/components/hint/TermHint";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName } from "@/lib/glossary";
import { useContainerWidth } from "@/lib/hooks";
import { DISEASE_IDS } from "@/lib/ids";
import type { DiseaseMap } from "@/lib/inference";
import { motion as tokens } from "@/lib/tokens";

const VIEW_W = 480;
const VIEW_H = 270;
const CX = VIEW_W / 2;
const CY = 135;
const R = 74;
const SW = 28;
const CIRC = 2 * Math.PI * R;

/** Distribution donut with direct labels (name + %) on the large slices and a hint-enabled legend. */
export function DonutChart({ posterior, title }: { posterior: DiseaseMap<number>; title: string }) {
  const [ref, width] = useContainerWidth<HTMLDivElement>();
  const scale = width > 0 ? Math.min(1, width / VIEW_W) : 1;
  const font = 13 / scale;

  const slices = DISEASE_IDS.reduce<Array<{ id: (typeof DISEASE_IDS)[number]; p: number; start: number }>>((acc, id) => {
    const start = acc.length === 0 ? 0 : acc[acc.length - 1].start + acc[acc.length - 1].p;
    acc.push({ id, p: posterior[id], start });
    return acc;
  }, []);
  const top = slices.reduce((a, b) => (b.p > a.p ? b : a));

  // Separate leader labels vertically on each side so adjacent slices never overlap.
  const rawLabels = slices
    .filter((s) => s.p >= 0.06)
    .map((s) => {
      const angle = (s.start + s.p / 2) * 2 * Math.PI - Math.PI / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const r1 = R + SW / 2 + 3;
      const r2 = r1 + 14;
      const x1 = CX + cos * r1;
      const y1 = CY + sin * r1;
      const x2 = CX + cos * r2;
      const y2 = CY + sin * r2;
      return { id: s.id, p: s.p, right: cos >= 0, x1, y1, x2, y2 };
    });

  const spreadSide = (list: typeof rawLabels) => {
    const sorted = [...list].sort((a, b) => a.y2 - b.y2);
    const minGap = font * 2 + 8;
    const minY = 24;
    const maxY = VIEW_H - 22;
    const ys = sorted.map((l) => Math.max(minY, Math.min(maxY, l.y2)));
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] - ys[i - 1] < minGap) ys[i] = ys[i - 1] + minGap;
    }
    if (ys.length > 0 && ys[ys.length - 1] > maxY) {
      ys[ys.length - 1] = maxY;
      for (let i = ys.length - 2; i >= 0; i--) {
        if (ys[i + 1] - ys[i] < minGap) ys[i] = ys[i + 1] - minGap;
      }
    }
    return sorted.map((l, idx) => ({ ...l, ly: ys[idx] }));
  };

  const leaderLabels = [...spreadSide(rawLabels.filter((l) => l.right)), ...spreadSide(rawLabels.filter((l) => !l.right))];

  return (
    <figure className="m-0">
      <div ref={ref}>
        <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="mx-auto block w-full max-w-[480px] overflow-visible" role="img" aria-label={`${title}. Largest share: ${diseaseName(top.id)} ${(top.p * 100).toFixed(1)} percent.`}>
          <g transform={`rotate(-90 ${CX} ${CY})`}>
            <circle cx={CX} cy={CY} r={R} fill="none" stroke="#E3EEFF" strokeWidth={SW} />
            {slices.map((s) => {
              const len = Math.max(0, s.p * CIRC - (s.p > 0.004 ? 2.5 : 0));
              return (
                <motion.circle
                  key={s.id}
                  cx={CX}
                  cy={CY}
                  r={R}
                  fill="none"
                  stroke={DISEASE_COLORS[s.id].base}
                  strokeWidth={SW}
                  initial={false}
                  animate={{ strokeDasharray: `${len} ${CIRC - len}`, strokeDashoffset: -s.start * CIRC }}
                  transition={tokens.bars}
                />
              );
            })}
          </g>
          {leaderLabels.map((l) => {
            const anchor = l.right ? "start" : "end";
            const tx = l.x2 + (l.right ? 6 : -6);
            return (
              <g key={l.id}>
                <polyline points={`${l.x1},${l.y1} ${l.x2},${l.ly}`} fill="none" stroke="#475569" strokeWidth={1.25} />
                <text x={tx} y={l.ly - 2} textAnchor={anchor} fontSize={font} fontWeight={600} fill="#0F172A" stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
                  {diseaseName(l.id)}
                </text>
                <text x={tx} y={l.ly + font} textAnchor={anchor} fontSize={font} fontWeight={700} fill="#0F172A" stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" style={{ fontFamily: "var(--font-mono)" }}>
                  {(l.p * 100).toFixed(1)}%
                </text>
              </g>
            );
          })}
          <text x={CX} y={CY - 2} textAnchor="middle" fontSize={26 / Math.max(scale, 0.7)} fontWeight={700} fill="#0F172A" style={{ fontFamily: "var(--font-mono)" }}>
            {(top.p * 100).toFixed(0)}%
          </text>
          <text x={CX} y={CY + 20} textAnchor="middle" fontSize={font} fill="#334155">
            top match
          </text>
        </svg>
      </div>
      <figcaption className="sr-only">{title}</figcaption>
      <ul className="mt-2 grid grid-cols-1 gap-y-1.5">
        {[...slices]
          .filter((s) => s.p >= 0.01)
          .sort((a, b) => b.p - a.p)
          .map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 text-base text-ink">
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-[4px]" style={{ backgroundColor: DISEASE_COLORS[s.id].base }} aria-hidden="true" />
                <DiseaseHint id={s.id} />
              </span>
              <span className="num font-semibold">{(s.p * 100).toFixed(1)}%</span>
            </li>
          ))}
      </ul>
    </figure>
  );
}
