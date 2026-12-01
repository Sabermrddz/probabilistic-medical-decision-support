"use client";

import { motion } from "framer-motion";
import { useId, useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel } from "@/components/ui/Panel";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName } from "@/lib/glossary";
import { useInference } from "@/lib/hooks";
import { SYMPTOM_IDS, type DiseaseId, type Method } from "@/lib/ids";
import type { Evidence } from "@/lib/inference";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { MethodToggle } from "./MethodToggle";

const LIMIT = 6;

const SHORT_NAME: Record<DiseaseId, string> = {
  influenza: "Flu",
  "common-cold": "Cold",
  "covid-19": "COVID",
  "allergic-rhinitis": "Allergy",
  "strep-throat": "Strep",
  bronchitis: "Bronch.",
  pneumonia: "Pneum.",
  gastroenteritis: "Stomach",
  migraine: "Migr.",
  "type-2-diabetes": "Diab.",
  other: "Other",
};

interface ChartDatum {
  id: DiseaseId;
  short: string;
  name: string;
  pct: number;
  color: string;
  ink: string;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: ChartDatum }> }) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;
  return (
    <div className="rounded-control border border-line-strong bg-white/95 px-3 py-2 shadow-pop backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
        <span className="text-sm font-semibold text-ink">{item.name}</span>
      </div>
      <p className="num mt-0.5 text-base font-bold" style={{ color: item.ink }}>
        {item.pct.toFixed(1)}%
      </p>
    </div>
  );
}

interface Props {
  evidence: Evidence;
  method: Method;
  onMethodChange: (method: Method) => void;
  /** Optional line under the method switch, e.g. "No symptoms yet, so these are the profile-adjusted priors." */
  note?: string;
  /** Actions shown below the chart. */
  actions?: ReactNode;
  className?: string;
}

/** Shared live result: ranked top six conditions and an interactive vertical bar chart. */
export function LiveResultPanel({ evidence, method, onMethodChange, note, actions, className }: Props) {
  const uid = useId().replace(/:/g, "");
  const [hoveredId, setHoveredId] = useState<DiseaseId | null>(null);
  const result = useInference(evidence, method);
  const rows = result.ranking.slice(0, LIMIT);
  const answered = result.observed.length;
  const leader = rows[0];
  const runnerUp = rows[1];
  const gap = leader && runnerUp ? leader.p - runnerUp.p : 0;

  const chartData: ChartDatum[] = rows.map((r) => ({
    id: r.id,
    short: SHORT_NAME[r.id],
    name: diseaseName(r.id),
    pct: Number((r.p * 100).toFixed(1)),
    color: DISEASE_COLORS[r.id].base,
    ink: DISEASE_COLORS[r.id].ink,
  }));

  const maxPct = Math.max(25, ...chartData.map((d) => d.pct));
  const yMax = maxPct > 75 ? 100 : maxPct > 50 ? 75 : maxPct > 25 ? 50 : 25;

  return (
    <Panel className={cn("p-5 md:p-6", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-display text-2xl font-semibold text-ink">Live result</h3>
        <p className="text-sm text-body">
          <span className="num font-semibold text-ink">{answered}</span> answered · <span className="num">{SYMPTOM_IDS.length - answered}</span> unknown
        </p>
      </div>
      <div className="mt-3">
        <MethodToggle size="sm" value={method} onChange={onMethodChange} />
      </div>
      {note && <p className="mt-3 text-sm text-body">{note}</p>}

      <div className="mt-5 space-y-2.5">
        {rows.map((r, idx) => {
          const color = DISEASE_COLORS[r.id];
          const isLeader = idx === 0;
          const percentage = r.p * 100;
          const active = hoveredId === r.id;

          return (
            <motion.div
              key={r.id}
              layout="position"
              transition={tokens.soft}
              onMouseEnter={() => setHoveredId(r.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                "rounded-control px-2.5 py-1.5 transition-colors",
                active ? "bg-mist" : isLeader ? "bg-accent-soft/45" : "hover:bg-mist/60",
              )}
            >
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "num grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold",
                      isLeader ? "text-white" : "bg-mist text-muted",
                    )}
                    style={isLeader ? { backgroundColor: color.base } : undefined}
                  >
                    {idx + 1}
                  </span>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color.base }} aria-hidden="true" />
                  <span className={cn("truncate font-semibold", isLeader ? "text-base text-ink" : "text-sm text-body")}>
                    {diseaseName(r.id)}
                  </span>
                </div>
                <span className={cn("num shrink-0 font-bold tabular-nums", isLeader ? "text-lg text-accent-ink" : "text-sm text-ink")}>
                  {percentage.toFixed(1)}%
                </span>
              </div>

              <div className="relative h-2.5 overflow-hidden rounded-full bg-[#E3EEFF]">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ background: `linear-gradient(90deg, ${color.base} 0%, ${color.base}CC 100%)` }}
                  initial={false}
                  animate={{ width: `${Math.max(percentage, 0.8).toFixed(2)}%` }}
                  transition={tokens.bars}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-5 rounded-card border border-line-strong bg-gradient-to-b from-[#F5F9FF] via-white to-white p-4 shadow-[0_8px_24px_-16px_rgba(37,99,235,0.28)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-accent-ink">Top 6 bar chart</h4>
          {leader && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-semibold text-ink shadow-xs">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: DISEASE_COLORS[leader.id].base }} aria-hidden="true" />
              {SHORT_NAME[leader.id]} <span className="num font-bold">{(leader.p * 100).toFixed(1)}%</span>
            </span>
          )}
        </div>

        <div
          role="img"
          aria-label={`Bar chart of top six conditions: ${chartData.map((d) => `${d.name} ${d.pct}%`).join(", ")}`}
          style={{ height: 210 }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 22, right: 6, bottom: 4, left: -12 }}>
              <defs>
                {chartData.map((d) => (
                  <linearGradient key={d.id} id={`${uid}-${d.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={d.color} stopOpacity={1} />
                    <stop offset="100%" stopColor={d.color} stopOpacity={0.68} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="#D8E8FF" strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="short"
                interval={0}
                tick={{ fontSize: 11, fill: "#0F172A", fontWeight: 600 }}
                tickLine={false}
                axisLine={{ stroke: "#BBD7FF" }}
              />
              <YAxis
                domain={[0, yMax]}
                tickFormatter={(v: number) => `${v}%`}
                tick={{ fontSize: 11, fill: "#475569" }}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip cursor={{ fill: "rgba(37, 99, 235, 0.08)", radius: 8 }} content={<CustomTooltip />} />
              <Bar
                dataKey="pct"
                radius={[8, 8, 2, 2]}
                maxBarSize={36}
                isAnimationActive={false}
                onMouseLeave={() => setHoveredId(null)}
              >
                {chartData.map((d) => {
                  const dimmed = hoveredId !== null && hoveredId !== d.id;
                  return (
                    <Cell
                      key={d.id}
                      fill={`url(#${uid}-${d.id})`}
                      fillOpacity={dimmed ? 0.45 : 1}
                      onMouseEnter={() => setHoveredId(d.id)}
                      style={{ transition: "fill-opacity 150ms ease", cursor: "pointer" }}
                    />
                  );
                })}
                <LabelList
                  dataKey="pct"
                  position="top"
                  formatter={(v: unknown) => `${Number(v).toFixed(0)}%`}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    fill: "#0F172A",
                    fontFamily: "var(--font-mono)",
                    stroke: "#ffffff",
                    strokeWidth: 3,
                    paintOrder: "stroke",
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {leader && runnerUp && (
        <div className="mt-4 flex items-center justify-between rounded-card border border-line bg-mist/70 px-4 py-2.5">
          <span className="text-sm font-semibold text-ink">Lead over #2</span>
          <span className="num rounded-full bg-white px-2.5 py-0.5 text-sm font-bold text-accent-ink ring-1 ring-line-strong">
            +{(gap * 100).toFixed(1)} pp
          </span>
        </div>
      )}

      {actions && <div className="mt-4 border-t border-line pt-4">{actions}</div>}
    </Panel>
  );
}
