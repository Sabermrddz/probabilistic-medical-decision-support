"use client";

import { Area, AreaChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName, symptomName } from "@/lib/glossary";
import type { DiseaseId } from "@/lib/ids";
import type { HistoryPoint, Ranked } from "@/lib/inference";

interface TickProps {
  x?: number;
  y?: number;
  index?: number;
  points: HistoryPoint[];
}

function Tick({ x = 0, y = 0, index = 0, points }: TickProps) {
  const p = points[index];
  const w = 74;
  if (!p) return <g />;
  const prefix = p.symptom ? p.label.replace(symptomName(p.symptom), "") : "";
  return (
    <foreignObject x={x - w / 2} y={y + 6} width={w} height={48}>
      <div className="text-center text-[13px] leading-4 text-ink">
        {p.symptom ? (
          <>
            <span>{prefix}</span>
            <SymptomHint id={p.symptom} />
          </>
        ) : (
          <span className="font-semibold">Start</span>
        )}
      </div>
    </foreignObject>
  );
}

interface LabelProps {
  x?: unknown;
  y?: unknown;
  index?: unknown;
  value?: unknown;
}

/** Line/area chart: how the leading conditions move as each symptom is added. */
export function HistoryChart({ points, final }: { points: HistoryPoint[]; final: Ranked[] }) {
  const ids: DiseaseId[] = final.slice(0, 5).map((r) => r.id);
  const data = points.map((p) => ({
    label: p.label,
    ...Object.fromEntries(ids.map((id) => [id, Number((p.posterior[id] * 100).toFixed(2))])),
  }));
  const last = data.length - 1;
  // Pre-compute non-overlapping vertical offsets for end-of-line labels.
  const labelOffsetById = (() => {
    const plotH = 258;
    const minGapPx = 18;
    const candidates = ids
      .map((id) => ({ id, p: (final.find((r) => r.id === id)?.p ?? 0) * 100 }))
      .filter((c) => c.p >= 2.5)
      .map((c) => {
        const rawY = 16 + ((100 - c.p) / 100) * plotH;
        const targetY = c.p > 88 ? rawY + 18 : rawY - 10;
        return { ...c, rawY, y: Math.max(16, Math.min(256, targetY)) };
      })
      .sort((a, b) => a.y - b.y);
    for (let i = 1; i < candidates.length; i++) {
      if (candidates[i].y - candidates[i - 1].y < minGapPx) {
        candidates[i].y = candidates[i - 1].y + minGapPx;
      }
    }
    return Object.fromEntries(candidates.map((c) => [c.id, c.y - c.rawY])) as Partial<Record<DiseaseId, number>>;
  })();

  const endLabel = (id: DiseaseId) =>
    function EndLabel({ x, y, index, value }: LabelProps) {
      if (Number(index) !== last || x === undefined || y === undefined || value === undefined) return <g />;
      const v = Number(value);
      if (v < 2.5) return <g />;
      const dy = labelOffsetById[id] ?? -12;
      return (
        <text x={Number(x) - 10} y={Number(y) + dy} textAnchor="end" fontSize={13} fontWeight={700} fill={DISEASE_COLORS[id].ink} stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
          {diseaseName(id)} {Math.round(v)}%
        </text>
      );
    };

  const desc = ids.map((id) => `${diseaseName(id)} ends at ${(final.find((r) => r.id === id)?.p ?? 0) * 100 > 0 ? ((final.find((r) => r.id === id)?.p ?? 0) * 100).toFixed(0) : "0"} percent`).join(", ");

  return (
    <div>
      <div className="scroll-thin overflow-x-auto">
        <div role="img" aria-label={`How the top conditions change as symptoms are added. ${desc}.`} style={{ minWidth: Math.max(520, points.length * 74 + 120), height: 330 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 16, right: 28, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#D6E6FF" vertical={false} />
              <XAxis dataKey="label" interval={0} height={56} tickLine={false} axisLine={{ stroke: "#BBD7FF" }} tick={<Tick points={points} />} />
              <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 13, fill: "#334155" }} tickLine={false} axisLine={false} width={48} />
              <Tooltip
                formatter={(value) => `${Number(value).toFixed(1)}%`}
                contentStyle={{ borderRadius: 12, border: "1px solid #D6E6FF", fontSize: 14, color: "#0F172A", boxShadow: "0 12px 28px -12px rgba(15,23,42,.3)" }}
                labelStyle={{ fontWeight: 700 }}
              />
              {ids.map((id) => (
                <Area
                  key={id}
                  type="monotone"
                  dataKey={id}
                  name={diseaseName(id)}
                  stroke={DISEASE_COLORS[id].base}
                  fill={DISEASE_COLORS[id].base}
                  fillOpacity={0.1}
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: "#fff" }}
                  activeDot={{ r: 6 }}
                  animationDuration={700}
                >
                  <LabelList dataKey={id} content={endLabel(id)} />
                </Area>
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2 text-base text-ink">
            <span className="h-1 w-6 rounded-full" style={{ backgroundColor: DISEASE_COLORS[id].base }} aria-hidden="true" />
            <DiseaseHint id={id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
