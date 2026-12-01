"use client";

import { useMemo, useState } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { GridIcon } from "@/components/icons";
import { NodePopover } from "@/components/ui/NodePopover";
import { DISEASE_COLORS, SYSTEM_COLORS } from "@/lib/colors";
import { GLOSSARY, symptomName } from "@/lib/glossary";
import { DISEASE_IDS, RISK_FACTOR_IDS, RISK_STATES, SYMPTOM_IDS, SYMPTOM_SYSTEM, emptyEvidence, type RiskFactorId, type SymptomId } from "@/lib/ids";
import { infer } from "@/lib/inference";
import { MODEL, RAW_MODEL } from "@/lib/model";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/useApp";

const W = 1100;
const H = 590;
const DISEASE = { x: W / 2, y: 222 };
const risk = RISK_FACTOR_IDS.map((id, i) => ({ id, x: 120 + i * 172, y: 46 }));
/** Rows are staggered by half a step so no symptom sits directly under another one. */
const symptoms = SYMPTOM_IDS.map((id, i) => ({ id, x: (Math.floor(i / 7) === 1 ? 149 : 76) + (i % 7) * 146, y: 398 + Math.floor(i / 7) * 62 }));

const link = (x1: number, y1: number, x2: number, y2: number) => {
  const m = (y2 - y1) * 0.5;
  return `M${x1} ${y1} C${x1} ${y1 + m}, ${x2} ${y2 - m}, ${x2} ${y2}`;
};

type OpenNode = { kind: "risk"; id: RiskFactorId } | { kind: "disease" } | { kind: "symptom"; id: SymptomId };

function Bar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-[#E3EEFF]" aria-hidden="true">
      <div className="h-full rounded-full" style={{ width: `${Math.max(value * 100, 1.5)}%`, backgroundColor: color }} />
    </div>
  );
}

function RiskCpt({ id }: { id: RiskFactorId }) {
  const meta = RAW_MODEL.riskFactors[id];
  const effects = useMemo(() => {
    const all = DISEASE_IDS.flatMap((d) => RISK_STATES[id].map((s) => ({ d, s, m: MODEL.multiplier[d][id][s] })));
    return all.sort((a, b) => Math.abs(Math.log(b.m)) - Math.abs(Math.log(a.m))).slice(0, 4);
  }, [id]);
  const src = RAW_MODEL.riskFactors[id].population[RISK_STATES[id][0]];
  return (
    <div className="text-base text-ink">
      <p className="text-sm font-semibold uppercase tracking-wide text-body">P({meta.label.toLowerCase()}) in the population</p>
      <ul className="mt-2 space-y-2">
        {meta.states.map((s) => (
          <li key={s.id}>
            <div className="flex justify-between text-base">
              <span>{s.label}</span>
              <span className="num font-semibold">{(meta.population[s.id].value * 100).toFixed(0)}%</span>
            </div>
            <Bar value={meta.population[s.id].value} color="#7C3AED" />
          </li>
        ))}
      </ul>
      <p className="mb-1 mt-4 text-sm font-semibold uppercase tracking-wide text-body">Strongest effects on the prior</p>
      <ul className="space-y-1">
        {effects.map((e) => (
          <li key={`${e.d}-${e.s}`} className="text-base">
            {meta.states.find((x) => x.id === e.s)?.label}: <DiseaseHint id={e.d} /> <span className="num font-semibold">×{e.m.toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-body">Source: {RAW_MODEL.sources[src.source]?.publisher ?? src.source}</p>
    </div>
  );
}

function DiseaseCpt() {
  const profile = useApp((s) => s.profile);
  const known = RISK_FACTOR_IDS.filter((f) => profile[f]).length;
  const result = useMemo(() => infer(MODEL, { symptoms: emptyEvidence(), profile }, "bayesian-network"), [profile]);
  return (
    <div className="text-base text-ink">
      <p className="text-sm font-semibold uppercase tracking-wide text-body">P(Disease | current profile)</p>
      <ul className="mt-2 space-y-1.5">
        {result.ranking.slice(0, 7).map((r) => (
          <li key={r.id}>
            <div className="flex justify-between">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: DISEASE_COLORS[r.id].base }} aria-hidden="true" />
                <DiseaseHint id={r.id} />
              </span>
              <span className="num font-semibold">{(r.p * 100).toFixed(1)}%</span>
            </div>
            <Bar value={r.p} color={DISEASE_COLORS[r.id].base} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-body">
        One CPT row for each of 288 parent combinations, with {MODEL.interactions.length} joint interaction terms. Your profile sets {known} of 6 parents; the rest are averaged over the population.
      </p>
    </div>
  );
}

function SymptomCpt({ id }: { id: SymptomId }) {
  const rows = DISEASE_IDS.map((d) => ({ d, cell: RAW_MODEL.likelihoods[d][id] })).sort((a, b) => b.cell.value - a.cell.value);
  return (
    <div className="text-base text-ink">
      <p className="text-sm font-semibold uppercase tracking-wide text-body">P({symptomName(id).toLowerCase()} | Disease)</p>
      <ul className="mt-2 space-y-1.5">
        {rows.map(({ d, cell }) => (
          <li key={d}>
            <div className="flex justify-between gap-3">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" />
                <DiseaseHint id={d} />
              </span>
              <span className="num font-semibold">
                {cell.value.toFixed(2)} <span className="text-sm font-normal text-body">{cell.isAssumed ? "estimate" : "published"}</span>
              </span>
            </div>
            <Bar value={cell.value} color={DISEASE_COLORS[d].base} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Interactive network: risk factors → Disease → symptoms, with flowing arrows and CPT popovers. */
export function NetworkGraph() {
  const [open, setOpen] = useState<{ node: OpenNode; el: HTMLElement } | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const focus = open ? (open.node.kind === "disease" ? "disease" : open.node.id) : hover;
  const isLit = (id: string) => focus === "disease" || focus === id;

  const riskEdge = (x: number, y: number, id: string) => {
    const lit = isLit(id);
    return <path key={id} d={link(x, y + 28, DISEASE.x + (x - W / 2) * 0.12, DISEASE.y - 44)} fill="none" stroke={lit ? "#6D28D9" : "#A78BFA"} strokeWidth={lit ? 3 : 2} className="edge-flow" markerEnd={lit ? "url(#arr-hot)" : "url(#arr)"} opacity={focus && !lit ? 0.3 : 0.9} />;
  };

  return (
    <div>
      <div className="scroll-thin overflow-x-auto rounded-card border border-line bg-white" tabIndex={0} role="region" aria-label="Bayesian network graph, scrollable">
        <div className="relative mx-auto" style={{ width: W, height: H }}>
          <svg width={W} height={H} className="absolute inset-0" aria-hidden="true">
            <defs>
              <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10z" fill="#7C8DB5" />
              </marker>
              <marker id="arr-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10z" fill="#1D4ED8" />
              </marker>
            </defs>
            {risk.map((r) => riskEdge(r.x, r.y, r.id))}
            {symptoms.map((s) => {
              const lit = isLit(s.id);
              return (
                <path
                  key={s.id}
                  d={link(DISEASE.x, DISEASE.y + 42, s.x, s.y - 24)}
                  fill="none"
                  stroke={lit ? "#1D4ED8" : SYSTEM_COLORS[SYMPTOM_SYSTEM[s.id]]}
                  strokeWidth={lit ? 3 : 1.75}
                  className="edge-flow"
                  markerEnd={focus === s.id ? "url(#arr-hot)" : undefined}
                  opacity={focus && !lit ? 0.18 : 0.7}
                />
              );
            })}
          </svg>

          {risk.map((r) => (
            <button
              key={r.id}
              type="button"
              onMouseEnter={() => setHover(r.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(r.id)}
              onBlur={() => setHover(null)}
              onClick={(e) => setOpen({ node: { kind: "risk", id: r.id }, el: e.currentTarget })}
              aria-label={`${RAW_MODEL.riskFactors[r.id].label}: open its probability table`}
              className="absolute grid h-14 w-[148px] -translate-x-1/2 -translate-y-1/2 place-content-center rounded-card border-2 border-[#C4B5FD] bg-[#F5F0FF] text-center shadow-card outline-none transition-transform hover:-translate-y-[calc(50%+2px)] focus-visible:ring-4 focus-visible:ring-accent/60"
              style={{ left: r.x, top: r.y }}
            >
              <span className="text-base font-bold leading-5 text-[#4C1D95]">{RAW_MODEL.riskFactors[r.id].label}</span>
              <span className="text-[13px] leading-4 text-[#4C1D95]">{RISK_STATES[r.id].length} states</span>
            </button>
          ))}

          <button
            type="button"
            onMouseEnter={() => setHover("disease")}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover("disease")}
            onBlur={() => setHover(null)}
            onClick={(e) => setOpen({ node: { kind: "disease" }, el: e.currentTarget })}
            aria-label="Disease node: open its probability table"
            className="absolute grid h-[88px] w-[250px] -translate-x-1/2 -translate-y-1/2 place-content-center rounded-panel border-2 border-accent bg-white text-center shadow-lift outline-none focus-visible:ring-4 focus-visible:ring-accent/60"
            style={{ left: DISEASE.x, top: DISEASE.y }}
          >
            <span className="font-display text-2xl font-semibold text-ink">Disease</span>
            <span className="mt-1 flex justify-center gap-1" aria-hidden="true">
              {DISEASE_IDS.map((d) => (
                <span key={d} className="h-3 w-3 rounded-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} />
              ))}
            </span>
            <span className="text-[13px] leading-5 text-body">11 states · parents: 6 risk factors</span>
          </button>

          {symptoms.map((s) => (
            <div
              key={s.id}
              onMouseEnter={() => setHover(s.id)}
              onMouseLeave={() => setHover(null)}
              className={cn("absolute flex h-[46px] w-[132px] -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-control border bg-white px-2 shadow-card", isLit(s.id) ? "border-accent" : "border-line-strong")}
              style={{ left: s.x, top: s.y }}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: SYSTEM_COLORS[SYMPTOM_SYSTEM[s.id]] }} aria-hidden="true" />
              <span className="min-w-0 flex-1 text-[13px] font-semibold leading-[15px] text-ink">
                <SymptomHint id={s.id} />
              </span>
              <button
                type="button"
                onClick={(e) => setOpen({ node: { kind: "symptom", id: s.id }, el: e.currentTarget })}
                onFocus={() => setHover(s.id)}
                onBlur={() => setHover(null)}
                aria-label={`Open probability table for ${symptomName(s.id)}`}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink outline-none ring-1 ring-line-strong hover:bg-[#D6E6FF] focus-visible:ring-2 focus-visible:ring-accent"
              >
                <GridIcon size={16} />
              </button>
            </div>
          ))}
          <p className="absolute bottom-2 left-3 rounded-chip bg-white/90 px-2 py-1 text-sm text-body">Arrows point from parent to child. Select a node to see its table.</p>
        </div>
      </div>

      <NodePopover
        anchor={open?.el ?? null}
        open={open !== null}
        onClose={() => setOpen(null)}
        title={
          open
            ? open.node.kind === "risk"
              ? RAW_MODEL.riskFactors[open.node.id].label
              : open.node.kind === "disease"
                ? "Disease"
                : GLOSSARY.symptoms[open.node.id].name
            : ""
        }
      >
        {open?.node.kind === "risk" && <RiskCpt id={open.node.id} />}
        {open?.node.kind === "disease" && <DiseaseCpt />}
        {open?.node.kind === "symptom" && <SymptomCpt id={open.node.id} />}
      </NodePopover>
    </div>
  );
}
