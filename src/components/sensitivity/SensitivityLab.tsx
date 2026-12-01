"use client";

import { motion } from "framer-motion";
import { useDeferredValue, useId, useMemo, useState, type CSSProperties } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MethodToggle } from "@/components/diagnosis/MethodToggle";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { ResetIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Counter, pctFormat } from "@/components/ui/Counter";
import { Panel, PanelHeading } from "@/components/ui/Panel";
import { SlidingToggle } from "@/components/ui/SlidingToggle";
import { PATIENTS, type PatientId } from "@/data/patients";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName, symptomName } from "@/lib/glossary";
import { DISEASE_IDS, SYMPTOM_IDS, emptyEvidence, type DiseaseId, type Method, type SymptomId } from "@/lib/ids";
import { infer, type DiseaseMap, type Evidence } from "@/lib/inference";
import { MODEL, withOverrides } from "@/lib/model";
import { motion as tokens } from "@/lib/tokens";
import { useApp } from "@/store/useApp";

type Source = "current" | PatientId;

function rescale(priors: DiseaseMap<number>, id: DiseaseId, value: number): DiseaseMap<number> {
  const v = Math.min(0.95, Math.max(0.001, value));
  const rest = 1 - priors[id];
  const k = rest > 0 ? (1 - v) / rest : 0;
  return Object.fromEntries(DISEASE_IDS.map((d) => [d, d === id ? v : priors[d] * k])) as DiseaseMap<number>;
}

function Slider({ label, hint, value, min, max, step, color, onChange, display }: { label: string; hint?: React.ReactNode; value: number; min: number; max: number; step: number; color: string; onChange: (v: number) => void; display: string }) {
  const id = useId();
  const style = { ["--fill" as string]: color, ["--pct" as string]: `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-base font-semibold text-ink">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
          <span className="min-w-0">{hint ?? label}</span>
        </span>
        <output htmlFor={id} className="num shrink-0 text-base font-bold text-ink">
          {display}
        </output>
      </div>
      <input id={id} type="range" className="range mt-1" min={min} max={max} step={step} value={value} style={style} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
    </div>
  );
}

interface ViewBoxLike {
  x?: number;
  y?: number;
}

function edgeAnchor(pct: number): "start" | "middle" | "end" {
  if (pct < 12) return "start";
  if (pct > 88) return "end";
  return "middle";
}

function selectClass() {
  return "h-12 w-full rounded-control border border-line-strong bg-white px-3 text-base text-ink outline-none focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent/25";
}

export function SensitivityLab() {
  const storeSymptoms = useApp((s) => s.symptoms);
  const storeProfile = useApp((s) => s.profile);
  const [source, setSource] = useState<Source>("classic");
  const [method, setMethod] = useState<Method>("naive-bayes");
  const [priors, setPriors] = useState<DiseaseMap<number>>({ ...MODEL.prior });
  const [lk, setLk] = useState<{ disease: DiseaseId; symptom: SymptomId; value: number }>({ disease: "influenza", symptom: "fever", value: MODEL.likelihood.influenza.fever });

  const evidence: Evidence = useMemo(() => {
    if (source === "current") return { symptoms: storeSymptoms, profile: storeProfile };
    const p = PATIENTS.find((x) => x.id === source) ?? PATIENTS[0];
    return { symptoms: { ...emptyEvidence(), ...p.symptoms }, profile: p.profile };
  }, [source, storeSymptoms, storeProfile]);

  const base = useMemo(() => infer(MODEL, evidence, method), [evidence, method]);
  const edited = useMemo(() => withOverrides(MODEL, { prior: priors, likelihood: lk }), [priors, lk]);
  const adj = useMemo(() => infer(edited, evidence, method), [edited, evidence, method]);

  const sweepInput = useDeferredValue({ priors, disease: lk.disease, symptom: lk.symptom, evidence, method });
  const sweep = useMemo(() => {
    const { priors: p, disease, symptom, evidence: e, method: m } = sweepInput;
    return Array.from({ length: 25 }, (_, i) => {
      const v = 0.02 + i * 0.04;
      const r = infer(withOverrides(MODEL, { prior: p, likelihood: { disease, symptom, value: v } }), e, m);
      return { v: Math.round(v * 100), p: Number((r.posterior[disease] * 100).toFixed(2)) };
    });
  }, [sweepInput]);

  const changed = DISEASE_IDS.some((d) => Math.abs(priors[d] - MODEL.prior[d]) > 1e-9) || Math.abs(lk.value - MODEL.likelihood[lk.disease][lk.symptom]) > 1e-9;
  const color = DISEASE_COLORS[lk.disease].base;
  const nowPct = Math.round(lk.value * 100);
  const modelPct = Math.round(MODEL.likelihood[lk.disease][lk.symptom] * 100);
  const nowPost = adj.posterior[lk.disease] * 100;

  function pickLikelihood(disease: DiseaseId, symptom: SymptomId) {
    setLk({ disease, symptom, value: MODEL.likelihood[disease][symptom] });
  }

  function reset() {
    setPriors({ ...MODEL.prior });
    setLk((l) => ({ ...l, value: MODEL.likelihood[l.disease][l.symptom] }));
  }

  const rows = adj.ranking;
  const observed = SYMPTOM_IDS.filter((s) => evidence.symptoms[s] !== "unknown");

  return (
    <div className="space-y-5">
      <Panel className="p-7 md:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Sensitivity</p>
        <h1 className="mt-1 max-w-[22ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold">How much does each assumption matter?</h1>
        <p className="mt-4 max-w-[62ch] text-lg text-ink">Drag a prior or a likelihood and watch the posterior move. Ghost ticks mark the original model, so every change is visible.</p>
      </Panel>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <Panel className="p-6 lg:col-span-5">
          <PanelHeading eyebrow="Priors" title="Starting probabilities">
            <Button variant="secondary" size="sm" icon={<ResetIcon size={18} />} iconPosition="left" magnetic={false} disabled={!changed} onClick={reset}>
              Reset
            </Button>
          </PanelHeading>
          <p className="mb-4 mt-2 text-base text-body">Moving one prior rescales the others so the total stays 100%.</p>
          <div className="space-y-2.5">
            {DISEASE_IDS.map((d) => (
              <Slider
                key={d}
                label={`${diseaseName(d)} prior`}
                hint={<DiseaseHint id={d} />}
                value={priors[d] * 100}
                min={0.1}
                max={95}
                step={0.1}
                color={DISEASE_COLORS[d].base}
                display={`${(priors[d] * 100).toFixed(1)}%`}
                onChange={(v) => setPriors((p) => rescale(p, d, v / 100))}
              />
            ))}
          </div>
        </Panel>

        <Panel className="p-6 lg:col-span-7">
          <PanelHeading eyebrow="Live posterior" title="Result with your changes" />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SlidingToggle<Source>
              size="sm"
              label="Patient evidence"
              value={source}
              onChange={setSource}
              options={[
                { value: "current", label: "My case", ariaLabel: "My diagnosis" },
                ...PATIENTS.map((p) => ({ value: p.id as Source, label: p.name })),
              ]}
            />
            <MethodToggle size="sm" value={method} onChange={setMethod} />
          </div>
          <div className="mt-3 text-base leading-7 text-body">
            Evidence in use:{" "}
            {observed.length === 0 ? (
              "none yet, so only the profile and priors count."
            ) : (
              <span className="inline-flex flex-wrap gap-x-3 gap-y-1.5">
                {observed.map((s) => (
                  <span key={s} className="whitespace-nowrap text-ink">
                    {evidence.symptoms[s] === "absent" ? "no " : ""}
                    <SymptomHint id={s} />
                  </span>
                ))}
              </span>
            )}
          </div>

          <ol className="mt-5 space-y-3" aria-label="Posterior by condition">
            {rows.map((r) => {
              const before = base.posterior[r.id];
              const diff = (r.p - before) * 100;
              const tickPct = Math.max(0.5, Math.min(before * 100, 99.5));
              return (
                <motion.li key={r.id} layout="position" transition={tokens.soft}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="flex min-w-0 items-center gap-2.5 text-base font-semibold text-ink">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: DISEASE_COLORS[r.id].base }} aria-hidden="true" />
                      <DiseaseHint id={r.id} />
                    </span>
                    <span className="flex shrink-0 items-center gap-2 sm:gap-3">
                      <span className="num shrink-0 whitespace-nowrap rounded-full bg-mist px-2 py-0.5 text-sm font-semibold text-ink">
                        {diff > 0.05 ? "▲ +" : diff < -0.05 ? "▼ −" : "• ±"}
                        {Math.abs(diff).toFixed(1)} pp
                      </span>
                      <Counter value={r.p} format={pctFormat(1)} className="w-[68px] shrink-0 text-right text-base font-bold text-ink" />
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-3.5 overflow-hidden rounded-full bg-[#E3EEFF]">
                    <motion.div className="h-full rounded-full" style={{ backgroundColor: DISEASE_COLORS[r.id].base }} initial={false} animate={{ width: `${Math.max(r.p * 100, 0.6)}%` }} transition={tokens.bars} />
                    <span className="absolute top-0 h-full w-[3px] bg-ink/80 ring-1 ring-white" style={{ left: `calc(${tickPct}% - 1px)` }} title={`Original model ${(before * 100).toFixed(1)}%`} />
                  </div>
                </motion.li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-body">
            <span className="mr-1 inline-block h-3 w-[3px] translate-y-0.5 rounded-full bg-ink" aria-hidden="true" /> tick = result with the original model
          </p>
        </Panel>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <Panel className="p-6 lg:col-span-5">
          <PanelHeading eyebrow="One likelihood" title="Change P(symptom | condition)" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Condition
              <select className={selectClass() + " mt-1"} value={lk.disease} onChange={(e) => pickLikelihood(DISEASE_IDS.find((d) => d === e.target.value) ?? lk.disease, lk.symptom)}>
                {DISEASE_IDS.map((d) => (
                  <option key={d} value={d}>
                    {diseaseName(d)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-ink">
              Symptom
              <select className={selectClass() + " mt-1"} value={lk.symptom} onChange={(e) => pickLikelihood(lk.disease, SYMPTOM_IDS.find((s) => s === e.target.value) ?? lk.symptom)}>
                {SYMPTOM_IDS.map((s) => (
                  <option key={s} value={s}>
                    {symptomName(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-5">
            <Slider
              label={`${symptomName(lk.symptom)} given ${diseaseName(lk.disease)}`}
              hint={
                <span>
                  P(<SymptomHint id={lk.symptom} /> | <DiseaseHint id={lk.disease} />)
                </span>
              }
              value={lk.value * 100}
              min={1}
              max={99}
              step={1}
              color={color}
              display={`${nowPct}%`}
              onChange={(v) => setLk((l) => ({ ...l, value: v / 100 }))}
            />
            <p className="mt-1 text-sm text-body">
              Model value: <span className="num font-semibold text-ink">{modelPct}%</span>
            </p>
          </div>
        </Panel>

        <Panel className="p-6 lg:col-span-7">
          <PanelHeading eyebrow="Sweep" title={`${diseaseName(lk.disease)} as the likelihood changes`} />
          <p className="mb-2 mt-2 text-base text-body">
            Horizontal: P({symptomName(lk.symptom).toLowerCase()} | {diseaseName(lk.disease).toLowerCase()}). Vertical: resulting posterior for {diseaseName(lk.disease)}.
          </p>
          <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-body">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block w-4 border-t-2 border-dashed border-ink" aria-hidden="true" />
              Model: <span className="num font-semibold text-ink">{modelPct}%</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full border-2 bg-white" style={{ borderColor: color }} aria-hidden="true" />
              Selected: <span className="num font-semibold text-ink">{nowPct}%</span> → <span className="num font-semibold text-ink">{nowPost.toFixed(1)}%</span>
            </span>
          </div>
          <div role="img" aria-label={`Posterior of ${diseaseName(lk.disease)} rises or falls as the likelihood moves from 2 to 98 percent. Now ${nowPost.toFixed(0)} percent.`} style={{ height: 296 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sweep} margin={{ top: 28, right: 24, bottom: 26, left: 4 }}>
                <CartesianGrid stroke="#D6E6FF" vertical={false} />
                <XAxis dataKey="v" type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 13, fill: "#334155" }} tickLine={false} axisLine={{ stroke: "#BBD7FF" }} label={{ value: "Likelihood", position: "insideBottom", offset: -14, fontSize: 13, fill: "#0F172A" }} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 13, fill: "#334155" }} tickLine={false} axisLine={false} width={48} />
                <Tooltip formatter={(v) => `${Number(v).toFixed(1)}%`} labelFormatter={(l) => `Likelihood ${l}%`} contentStyle={{ borderRadius: 12, border: "1px solid #D6E6FF", fontSize: 14, color: "#0F172A" }} />
                <ReferenceLine
                  x={modelPct}
                  stroke="#0F172A"
                  strokeDasharray="5 5"
                  label={({ viewBox }: { viewBox?: ViewBoxLike }) => {
                    if (!viewBox || viewBox.x === undefined || viewBox.y === undefined) return <g />;
                    return (
                      <text x={viewBox.x} y={viewBox.y - 10} textAnchor={edgeAnchor(modelPct)} fontSize={13} fontWeight={600} fill="#0F172A" stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
                        Model
                      </text>
                    );
                  }}
                />
                <Area type="monotone" dataKey="p" name={diseaseName(lk.disease)} stroke={color} fill={color} fillOpacity={0.16} strokeWidth={3} isAnimationActive={false} />
                <ReferenceDot
                  x={nowPct}
                  y={nowPost}
                  r={7}
                  fill="#fff"
                  stroke={color}
                  strokeWidth={4}
                  label={({ viewBox }: { viewBox?: ViewBoxLike }) => {
                    if (!viewBox || viewBox.x === undefined || viewBox.y === undefined) return <g />;
                    const placeBelow = nowPost > 78;
                    return (
                      <text
                        x={viewBox.x}
                        y={viewBox.y + (placeBelow ? 24 : -14)}
                        textAnchor={edgeAnchor(nowPct)}
                        fontSize={13}
                        fontWeight={700}
                        fill="#0F172A"
                        stroke="#ffffff"
                        strokeWidth={4}
                        strokeLinejoin="round"
                        paintOrder="stroke"
                      >
                        {`${nowPost.toFixed(0)}%`}
                      </text>
                    );
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}
