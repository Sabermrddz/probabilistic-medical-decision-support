"use client";

import { useMemo, useState, type ReactNode } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { Button } from "@/components/ui/Button";
import { SlidingToggle } from "@/components/ui/SlidingToggle";
import { Tex } from "@/components/ui/Tex";
import { DISEASE_COLORS, MATH_COLORS } from "@/lib/colors";
import { fmt, texNum } from "@/lib/format";
import { DISEASE_IDS, RISK_FACTOR_IDS, type DiseaseId, type RiskFactorId } from "@/lib/ids";
import type {
  BayesNetTrace,
  CptAssignment,
  EnumerationRow,
  LikelihoodRow,
  NaiveBayesTrace,
  PosteriorRow,
  PriorRow,
  ProductRow,
  ScoreTotals,
  Trace,
} from "@/lib/inference";
import { RAW_MODEL } from "@/lib/model";
import { cn } from "@/lib/utils";

// ---- shared bits -------------------------------------------------------------------------------------------

const HEAD = {
  prior: "bg-[#DCE9FF] text-[#1E3A8A]",
  like: "bg-[#CFF3EE] text-[#115E59]",
  product: "bg-[#FDE9C4] text-[#78350F]",
  total: "bg-[#E2E8F0] text-[#1E293B]",
  post: "bg-[#E0E1FF] text-[#312E81]",
  risk: "bg-[#EBE3FF] text-[#4C1D95]",
  plain: "bg-[#EEF4FF] text-ink",
} as const;
const CELL = {
  prior: "bg-[#F4F8FF]",
  like: "bg-[#F1FBF9]",
  product: "bg-[#FFF8EA]",
  total: "bg-[#F4F6F9]",
  post: "bg-[#F3F3FF]",
  risk: "bg-[#F7F3FF]",
  plain: "bg-white",
} as const;
type Tone = keyof typeof HEAD;

function Table({ children, maxH = 440, className }: { children: ReactNode; maxH?: number; className?: string }) {
  return (
    <div className={cn("scroll-thin overflow-auto rounded-card border border-line bg-white", className)} style={{ maxHeight: maxH }} tabIndex={0} role="region" aria-label="Scrollable table">
      <table className="mtab w-full min-w-[640px] border-separate border-spacing-0 text-[15px] leading-6 text-ink">{children}</table>
    </div>
  );
}

function Th({ tone = "plain", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <th className={cn("sticky top-0 z-10 whitespace-nowrap border-b border-line px-3 py-2.5 text-left text-sm font-bold", HEAD[tone], className)}>{children}</th>;
}

function Td({ tone = "plain", children, className, colSpan }: { tone?: Tone; children?: ReactNode; className?: string; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("border-b border-line/70 px-3 py-2 align-middle", CELL[tone], className)}>
      {children}
    </td>
  );
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const w = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <span className="inline-block h-2.5 w-20 overflow-hidden rounded-full bg-[#E3EEFF] align-middle" aria-hidden="true">
      <span className="block h-full rounded-full" style={{ width: `${w}%`, backgroundColor: color }} />
    </span>
  );
}

function DiseaseName({ id }: { id: DiseaseId }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap font-semibold">
      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: DISEASE_COLORS[id].base }} aria-hidden="true" />
      <DiseaseHint id={id} />
    </span>
  );
}

const factorLabel = (f: RiskFactorId) => RAW_MODEL.riskFactors[f].label;
const stateLabel = (f: RiskFactorId, s: string | null) => (s ? RAW_MODEL.riskFactors[f].states.find((x) => x.id === s)?.label ?? s : "Not sure");
const mul = (x: number) => `×${x.toFixed(2)}`;

function assignmentText(a: Record<RiskFactorId, string>): string {
  return RISK_FACTOR_IDS.map((f) => stateLabel(f, a[f])).join(" · ");
}

export function StepCard({ n, title, tex, children }: { n: number; title: string; tex?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`math-step-${n}`} className="rounded-card border border-line bg-white/90 p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent font-mono text-base font-bold text-white">{n}</span>
        <h3 id={`math-step-${n}`} className="font-display text-xl font-semibold text-ink md:text-2xl">
          {title}
        </h3>
      </div>
      {tex && (
        <div className="mt-3 overflow-x-auto rounded-control bg-mist px-4 py-2">
          <Tex tex={tex} display />
        </div>
      )}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

// ---- Step 1: priors ------------------------------------------------------------------------------------------

function PriorTable({ rows, normalizer, normalizedLabel }: { rows: PriorRow[]; normalizer: number; normalizedLabel: string }) {
  const max = Math.max(...rows.map((r) => r.normalized));
  return (
    <Table>
      <thead>
        <tr>
          <Th>Condition</Th>
          <Th tone="prior">Base P(D)</Th>
          <Th tone="risk">How risk factors changed it</Th>
          <Th tone="prior">Unnormalized</Th>
          <Th tone="post">{normalizedLabel}</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const chips = [
            ...r.factors.filter((f) => f.multiplier !== null && Math.abs(f.multiplier - 1) > 1e-9).map((f) => ({ k: f.factor, text: `${factorLabel(f.factor)}: ${stateLabel(f.factor, f.state)} ${mul(f.multiplier ?? 1)}` })),
            ...r.interactions.map((i, idx) => ({
              k: `i${idx}`,
              text: `Interaction ${(Object.entries(i.when) as Array<[RiskFactorId, string]>).map(([f, s]) => stateLabel(f, s)).join(" + ")} ${mul(i.multiplier)}`,
            })),
          ];
          const chain = [r.base, ...r.factors.filter((f) => f.multiplier !== null).map((f) => f.multiplier ?? 1), ...r.interactions.map((i) => i.multiplier)];
          const tex = `${chain.map((v, i) => (i === 0 ? texNum(v) : `\\times ${texNum(v)}`)).join(" ")} = ${texNum(r.unnormalized)}`;
          return (
            <tr key={r.disease}>
              <Td>
                <DiseaseName id={r.disease} />
              </Td>
              <Td tone="prior" className="num font-semibold">{fmt(r.base)}</Td>
              <Td tone="risk">
                <div className="flex flex-wrap gap-1.5">
                  {chips.length === 0 ? <span className="text-sm text-body">no change</span> : chips.map((c) => <span key={c.k} className="rounded-full bg-[#EBE3FF] px-2.5 py-0.5 text-sm font-medium text-[#4C1D95]">{c.text}</span>)}
                </div>
                <div className="mt-1 overflow-x-auto whitespace-nowrap"><Tex tex={tex} /></div>
              </Td>
              <Td tone="prior" className="num">{fmt(r.unnormalized)}</Td>
              <Td tone="post">
                <div className="flex items-center gap-3 whitespace-nowrap">
                  <Tex tex={`\\dfrac{${texNum(r.unnormalized)}}{${texNum(normalizer)}} = \\mathbf{${texNum(r.normalized)}}`} />
                  <MiniBar value={r.normalized} max={max} color={DISEASE_COLORS[r.disease].base} />
                </div>
              </Td>
            </tr>
          );
        })}
        <tr>
          <Td tone="total" className="font-bold" colSpan={3}>Σ unnormalized</Td>
          <Td tone="total" className="num font-bold">{fmt(normalizer)}</Td>
          <Td tone="total" className="num font-bold">{fmt(rows.reduce((a, r) => a + r.normalized, 0))}</Td>
        </tr>
      </tbody>
    </Table>
  );
}

export function Step1({ trace }: { trace: Trace }) {
  if (trace.method === "naive-bayes") {
    return (
      <StepCard n={1} title="Prior P(D), adjusted by risk factors" tex={"P'(D)=\\dfrac{P(D)\\prod_k m_k(D)}{\\sum_{d} P(d)\\prod_k m_k(d)}"}>
        <p className="text-base text-body">Each known risk factor multiplies the starting probability of a condition. Unknown factors are skipped. The results are rescaled so they add up to 1.</p>
        <PriorTable rows={trace.step1.rows} normalizer={trace.step1.normalizer} normalizedLabel="Adjusted prior = u ÷ Σu" />
      </StepCard>
    );
  }
  return <Step1Bn trace={trace} />;
}

function Step1Bn({ trace }: { trace: BayesNetTrace }) {
  const list: CptAssignment[] = trace.step1.assignments;
  const first = list[0];
  const [shownCount, setShownCount] = useState(8);
  return (
    <StepCard n={1} title="Risk factors → Disease: the CPT P(D | parents)" tex={"P(D\\mid r)=\\dfrac{P(D)\\prod_k m_k(D, r_k)\\prod_j i_j(D, r)}{\\sum_{d}P(d)\\prod_k m_k(d, r_k)\\prod_j i_j(d, r)}"}>
      <p className="text-base text-body">
        The six risk factors are parents of Disease. Their CPT combines the single-factor multipliers with joint interaction terms (for example older age together with smoking).
        {list.length > 1 ? ` Unknown factors are enumerated: ${list.length} assignments, each weighted by how common it is in the population.` : " Every factor is known, so there is exactly one assignment."}
      </p>
      <p className="text-base font-semibold text-ink">
        Assignment 1 of {list.length}: {assignmentText(first.assignment)} <span className="num font-medium text-body">· P(assignment) = {fmt(first.weight)}</span>
      </p>
      <PriorTable rows={first.rows} normalizer={first.normalizer} normalizedLabel="P(D | parents) = u ÷ Σu" />
      {list.length > 1 && (
        <div>
          <Table maxH={260}>
            <thead>
              <tr>
                <Th>#</Th>
                <Th>Risk-factor assignment</Th>
                <Th tone="prior">P(assignment)</Th>
              </tr>
            </thead>
            <tbody>
              {list.slice(0, shownCount).map((a) => (
                <tr key={a.index}>
                  <Td className="num">{a.index + 1}</Td>
                  <Td>{assignmentText(a.assignment)}</Td>
                  <Td tone="prior" className="num">{fmt(a.weight)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {shownCount < list.length && (
            <Button variant="ghost" size="sm" magnetic={false} className="mt-2" onClick={() => setShownCount((c) => Math.min(list.length, c + 40))}>
              Show more assignments ({list.length - shownCount} left)
            </Button>
          )}
        </div>
      )}
    </StepCard>
  );
}

// ---- Step 2: likelihoods -----------------------------------------------------------------------------------

function LikelihoodMatrix({ rows }: { rows: LikelihoodRow[] }) {
  return (
    <Table maxH={460}>
      <thead>
        <tr>
          <Th className="left-0 z-20 min-w-[170px]">Symptom</Th>
          {DISEASE_IDS.map((d) => (
            <Th key={d} tone="like" className="min-w-[112px]">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" /><DiseaseHint id={d} /></span>
            </Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) =>
          r.state === "unknown" ? (
            <tr key={r.symptom}>
              <Td className="sticky left-0 z-[5] font-semibold"><SymptomHint id={r.symptom} /></Td>
              <Td tone="plain" colSpan={DISEASE_IDS.length} className="text-sm italic text-body">
                Unknown: skipped. It changes nothing because P(present | D) + P(absent | D) = 1.
              </Td>
            </tr>
          ) : (
            <tr key={r.symptom}>
              <Td className="sticky left-0 z-[5] font-semibold">
                <SymptomHint id={r.symptom} />
                <span className={cn("ml-2 rounded-full px-2 py-0.5 text-sm font-medium", r.state === "present" ? "bg-[#DCE9FF] text-[#1E3A8A]" : "bg-[#E2E8F0] text-[#1E293B]")}>{r.state}</span>
              </Td>
              {DISEASE_IDS.map((d) => {
                const c = r.cells[d];
                return (
                  <Td key={d} tone="like" className="whitespace-nowrap">
                    {r.state === "present" ? <span className="num font-semibold">{fmt(c.p)}</span> : <Tex tex={`1-${texNum(c.p)}=\\mathbf{${texNum(c.used ?? 0)}}`} />}
                  </Td>
                );
              })}
            </tr>
          ),
        )}
      </tbody>
    </Table>
  );
}

function LikelihoodList({ rows }: { rows: LikelihoodRow[] }) {
  const items = rows.filter((r) => r.state !== "unknown");
  const skipped = rows.filter((r) => r.state === "unknown");
  return (
    <Table maxH={460}>
      <thead>
        <tr>
          <Th>Symptom</Th>
          <Th>Condition</Th>
          <Th tone="like">Operation</Th>
          <Th tone="like">Value used</Th>
        </tr>
      </thead>
      <tbody>
        {items.flatMap((r) =>
          DISEASE_IDS.map((d) => {
            const c = r.cells[d];
            return (
              <tr key={`${r.symptom}-${d}`}>
                <Td className="font-semibold"><SymptomHint id={r.symptom} /> <span className="text-sm font-normal text-body">({r.state})</span></Td>
                <Td><DiseaseName id={d} /></Td>
                <Td tone="like" className="whitespace-nowrap">
                  <Tex tex={r.state === "present" ? `P(\\text{present}\\mid D)=${texNum(c.p)}` : `1-P(\\text{present}\\mid D)=1-${texNum(c.p)}`} />
                </Td>
                <Td tone="like" className="num font-bold">{fmt(c.used ?? 0)}</Td>
              </tr>
            );
          }),
        )}
        {skipped.map((r) => (
          <tr key={r.symptom}>
            <Td className="font-semibold"><SymptomHint id={r.symptom} /></Td>
            <Td colSpan={3} className="text-sm italic text-body">Unknown: skipped for every condition.</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export function Step2({ trace }: { trace: Trace }) {
  const [mode, setMode] = useState<"matrix" | "list">("matrix");
  return (
    <StepCard n={2} title="Symptom likelihoods P(symptom | D)" tex={"\\text{present: } P(s\\mid D)\\qquad \\text{absent: } 1-P(s\\mid D)\\qquad \\text{unknown: skipped}"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] text-base text-body">
          {trace.method === "naive-bayes" ? "One value per symptom and condition." : "These are the symptom nodes' CPT entries: one value per symptom and condition."} Present uses the table value, absent uses one minus it.
        </p>
        <SlidingToggle
          size="sm"
          label="Likelihood layout"
          value={mode}
          onChange={setMode}
          options={[
            { value: "matrix", label: "Matrix" },
            { value: "list", label: "One row each" },
          ]}
        />
      </div>
      {mode === "matrix" ? <LikelihoodMatrix rows={trace.step2} /> : <LikelihoodList rows={trace.step2} />}
    </StepCard>
  );
}

// ---- Step 3: running products ----------------------------------------------------------------------------

function ProductTable({ rows, startLabel }: { rows: ProductRow[]; startLabel: string }) {
  const maxScore = Math.max(...rows.map((r) => r.score));
  return (
    <Table maxH={480}>
      <thead>
        <tr>
          <Th>Condition</Th>
          <Th>Step</Th>
          <Th tone="product">Operation</Th>
          <Th tone="product">Running product</Th>
          <Th tone="total">Log-space Σ ln</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const color = DISEASE_COLORS[r.disease].base;
          const border = { borderLeft: `4px solid ${color}` };
          return (
            <ProductGroup key={r.disease} r={r} startLabel={startLabel} border={border} color={color} maxScore={maxScore} />
          );
        })}
      </tbody>
    </Table>
  );
}

function ProductGroup({ r, startLabel, border, color, maxScore }: { r: ProductRow; startLabel: string; border: { borderLeft: string }; color: string; maxScore: number }) {
  return (
    <>
      <tr>
        <Td className="font-semibold" ><span style={border} className="-ml-3 block pl-2"><DiseaseName id={r.disease} /></span></Td>
        <Td className="text-sm text-body">start</Td>
        <Td tone="product"><Tex tex={`${startLabel} = ${texNum(r.start)}`} /></Td>
        <Td tone="product" className="num font-semibold">{fmt(r.start)}</Td>
        <Td tone="total" className="num">{Math.log(r.start).toFixed(4)}</Td>
      </tr>
      {r.steps.map((s, i) => (
        <tr key={s.symptom}>
          <Td />
          <Td className="whitespace-nowrap text-sm"><SymptomHint id={s.symptom} /> <span className="text-body">({s.state})</span></Td>
          <Td tone="product" className="whitespace-nowrap"><Tex tex={`${texNum(s.before)}\\times ${texNum(s.factor)} = ${texNum(s.after)}`} /></Td>
          <Td tone="product" className="num font-semibold">{fmt(s.after)}</Td>
          <Td tone="total" className="num" aria-label={`step ${i + 1}`}>{s.logAfter.toFixed(4)}</Td>
        </tr>
      ))}
      <tr>
        <Td />
        <Td className="text-sm font-bold">score</Td>
        <Td tone="post" className="whitespace-nowrap">
          <Tex tex={`e^{${r.logScore.toFixed(4)}} = \\mathbf{${texNum(r.score)}}`} />
        </Td>
        <Td tone="post" className="font-bold">
          <span className="flex items-center gap-3"><span className="num rounded-md bg-white px-2 py-0.5 ring-2" style={{ ["--tw-ring-color" as string]: color }}>{fmt(r.score)}</span><MiniBar value={r.score} max={maxScore} color={color} /></span>
        </Td>
        <Td tone="total" className="num font-bold">{r.logScore.toFixed(4)}</Td>
      </tr>
    </>
  );
}

export function Step3({ trace }: { trace: Trace }) {
  const isNb = trace.method === "naive-bayes";
  return (
    <StepCard n={3} title={isNb ? "Running product per condition" : "Likelihood product per condition"} tex={isNb ? "S(D)=P'(D)\\cdot\\prod_i P(e_i\\mid D)\\qquad \\ln S(D)=\\ln P'(D)+\\sum_i \\ln P(e_i\\mid D)" : "L(D)=\\prod_i P(e_i\\mid D)\\qquad \\ln L(D)=\\sum_i \\ln P(e_i\\mid D)"}>
      <p className="text-base text-body">
        {isNb ? "Start from the adjusted prior and multiply in one symptom at a time. The last column is the same calculation in log-space, which is what the engine uses to stay numerically safe." : "Multiply the symptom likelihoods for each condition, starting from 1. The enumeration below combines this with the risk-factor weights."}
      </p>
      <ProductTable rows={trace.step3} startLabel={isNb ? "P'(D)" : "1"} />
    </StepCard>
  );
}

// ---- Enumeration (Bayesian network) -----------------------------------------------------------------------

export function EnumerationStep({ trace, n = 4 }: { trace: BayesNetTrace; n?: number }) {
  const rows: EnumerationRow[] = trace.enumeration;
  const [limit, setLimit] = useState(44);
  const max = useMemo(() => rows.reduce((m, r) => Math.max(m, r.joint), 0), [rows]);
  return (
    <StepCard n={n} title="Enumeration: one row per joint assignment" tex={"P(r, D, e)=P(r)\\cdot P(D\\mid r)\\cdot\\prod_i P(e_i\\mid D)"}>
      <p className="text-base text-body">
        {rows.length} rows = {trace.step1.assignments.length} risk-factor assignment{trace.step1.assignments.length === 1 ? "" : "s"} × {DISEASE_IDS.length} conditions. Each joint is the product of three numbers.
      </p>
      <Table maxH={520}>
        <thead>
          <tr>
            <Th>#</Th>
            <Th tone="risk">Risk factors r</Th>
            <Th>Condition</Th>
            <Th tone="risk">P(r)</Th>
            <Th tone="prior">P(D | r)</Th>
            <Th tone="like">Π P(e | D)</Th>
            <Th tone="product">Joint = product</Th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((r, i) => (
            <tr key={i}>
              <Td className="num text-sm">{r.index + 1}</Td>
              <Td tone="risk" className="min-w-[220px] text-sm">{assignmentText(r.assignment)}</Td>
              <Td><DiseaseName id={r.disease} /></Td>
              <Td tone="risk" className="num">{fmt(r.weight)}</Td>
              <Td tone="prior" className="num">{fmt(r.cpt)}</Td>
              <Td tone="like" className="num">{fmt(r.likelihood)}</Td>
              <Td tone="product" className="whitespace-nowrap">
                <span className="flex items-center gap-3">
                  <Tex tex={`${texNum(r.weight)}\\times ${texNum(r.cpt)}\\times ${texNum(r.likelihood)}=\\mathbf{${texNum(r.joint)}}`} />
                  <MiniBar value={r.joint} max={max} color={DISEASE_COLORS[r.disease].base} />
                </span>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      {limit < rows.length && (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" magnetic={false} onClick={() => setLimit((l) => Math.min(rows.length, l + 110))}>
            Show 110 more rows
          </Button>
          <Button variant="ghost" size="sm" magnetic={false} onClick={() => setLimit(rows.length)}>
            Show all {rows.length} rows
          </Button>
        </div>
      )}
    </StepCard>
  );
}

// ---- Step 4 and 5 -----------------------------------------------------------------------------------------

export function Step4({ trace, n }: { trace: Trace; n: number }) {
  const t: ScoreTotals = trace.step4;
  const max = Math.max(...DISEASE_IDS.map((d) => t.scores[d]));
  const isBn = trace.method === "bayesian-network";
  const terms = DISEASE_IDS.map((d) => texNum(t.scores[d])).join(" + ");
  return (
    <StepCard n={n} title="Normalizing total" tex={isBn ? "Z=\\sum_{D}\\sum_{r}P(r,D,e)" : "Z=\\sum_{d}S(d)"}>
      <Table maxH={380}>
        <thead>
          <tr>
            <Th>Condition</Th>
            <Th tone="product">{isBn ? "Σ over assignments of the joint" : "Score S(D)"}</Th>
            <Th tone="total">Share of the total</Th>
          </tr>
        </thead>
        <tbody>
          {DISEASE_IDS.map((d) => {
            const sumTex = isBn ? terms_for(trace as BayesNetTrace, d) : null;
            return (
              <tr key={d}>
                <Td><DiseaseName id={d} /></Td>
                <Td tone="product" className="whitespace-nowrap">
                  {sumTex ? <Tex tex={`${sumTex}=\\mathbf{${texNum(t.scores[d])}}`} /> : <span className="num font-semibold">{fmt(t.scores[d])}</span>}
                </Td>
                <Td tone="total"><span className="flex items-center gap-3"><MiniBar value={t.scores[d]} max={max} color={DISEASE_COLORS[d].base} /><span className="num text-sm">{fmt(t.scores[d] / t.total)}</span></span></Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
      <div className="overflow-x-auto rounded-control bg-[#E2E8F0] px-4 py-3">
        <Tex tex={`Z=${terms}=\\mathbf{${texNum(t.total)}}`} display />
      </div>
    </StepCard>
  );
}

function terms_for(trace: BayesNetTrace, d: DiseaseId): string {
  const list = trace.enumeration.filter((r) => r.disease === d);
  if (list.length <= 4) return list.map((r) => texNum(r.joint)).join("+");
  return `\\sum_{r=1}^{${list.length}}P(r,\\text{D},e)`;
}

export function Step5({ rows, n }: { rows: PosteriorRow[]; n: number }) {
  const sorted = [...rows].sort((a, b) => b.posterior - a.posterior);
  return (
    <StepCard n={n} title="Final posterior = score ÷ total" tex={"P(D\\mid e)=\\dfrac{S(D)}{Z}"}>
      <Table maxH={440}>
        <thead>
          <tr>
            <Th>Condition</Th>
            <Th tone="product">Score</Th>
            <Th tone="total">Total Z</Th>
            <Th tone="post">Arithmetic</Th>
            <Th tone="post">Posterior</Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r, i) => (
            <tr key={r.disease}>
              <Td><DiseaseName id={r.disease} /></Td>
              <Td tone="product" className="num">{fmt(r.score)}</Td>
              <Td tone="total" className="num">{fmt(r.total)}</Td>
              <Td tone="post" className="whitespace-nowrap"><Tex tex={`\\dfrac{${texNum(r.score)}}{${texNum(r.total)}}=${r.posterior.toFixed(4)}`} /></Td>
              <Td tone="post">
                <span className="flex items-center gap-3">
                  <span className={cn("num rounded-md px-2 py-0.5 text-base font-bold ring-2", i === 0 ? "bg-white" : "bg-white/70")} style={{ ["--tw-ring-color" as string]: DISEASE_COLORS[r.disease].base }}>{(r.posterior * 100).toFixed(2)}%</span>
                  <MiniBar value={r.posterior} max={sorted[0].posterior} color={DISEASE_COLORS[r.disease].base} />
                </span>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </StepCard>
  );
}

export type { NaiveBayesTrace };
