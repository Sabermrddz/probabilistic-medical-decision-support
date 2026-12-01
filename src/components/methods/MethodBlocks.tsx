"use client";

import { useMemo, type ReactNode } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { Tex } from "@/components/ui/Tex";
import { DISEASE_COLORS, MATH_COLORS } from "@/lib/colors";
import { texNum } from "@/lib/format";
import { BN_EXAMPLE_INPUT, NB_EXAMPLE_INPUT, bayesNetExample, naiveBayesExample } from "@/lib/inference";
import { AnimatedFormula, part } from "./AnimatedFormula";

function MethodHeader({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <header>
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent-ink">Method {String(n).padStart(2, "0")}</p>
      <h2 className="mt-1 font-display text-3xl font-semibold text-ink md:text-4xl">{title}</h2>
      <p className="mt-2 max-w-[60ch] text-lg font-medium text-ink">{children}</p>
    </header>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-accent-ink">{children}</h3>;
}

function TermList({ items }: { items: Array<{ term: string; label: string; children: ReactNode }> }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2" aria-label="Symbol meanings">
      {items.map((it) => (
        <li key={it.label} className="rounded-card border border-line bg-white p-4">
          <div className="min-w-0 whitespace-nowrap text-base font-semibold text-ink">
            <Tex tex={it.term} />
          </div>
          <p className="mt-1.5 text-base font-medium text-ink">
            <span className="font-bold">{it.label}:</span> {it.children}
          </p>
        </li>
      ))}
    </ul>
  );
}

function ResultBars({ items }: { items: Array<{ label: ReactNode; value: number; color: string }> }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-ink">Posterior</p>
      <ul className="space-y-3 rounded-card border border-line bg-mist p-4" aria-label="Posterior">
        {items.map((it, i) => (
          <li key={i}>
            <div className="flex items-baseline justify-between text-base font-bold text-ink">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />
                {it.label}
              </span>
              <span className="num">{(it.value * 100).toFixed(2)}%</span>
            </div>
            <div className="mt-1 h-4 overflow-hidden rounded-full bg-[#DCE9FF]">
              <div className="h-full rounded-full" style={{ width: `${it.value * 100}%`, backgroundColor: it.color }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ExampleStep({ n, name, formula, color, children }: { n: number; name: string; formula: string; color: string; children: ReactNode }) {
  return (
    <li className="border-b border-line/70 py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: color }}>
          {n}
        </span>
        <span className="text-base font-bold uppercase tracking-[0.06em]" style={{ color }}>
          {name}
        </span>
        <span className="whitespace-nowrap text-base font-semibold" style={{ color }}>
          <Tex tex={formula} />
        </span>
      </div>
      <div className="mt-1.5 space-y-0.5 pl-9">{children}</div>
    </li>
  );
}

function MathRow({ label, tex, strong }: { label: ReactNode; tex: string; strong?: boolean }) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-0.5 sm:grid-cols-[minmax(120px,165px)_1fr] sm:items-baseline">
      <span className="text-base font-medium text-ink">{label}</span>
      <div className={strong ? "whitespace-nowrap text-base font-bold text-ink" : "whitespace-nowrap text-base font-medium text-ink"}>
        <Tex tex={tex} />
      </div>
    </div>
  );
}

const flu = <DiseaseHint id="influenza">Flu</DiseaseHint>;
const fever = <SymptomHint id="fever" />;

// ---------------------------------------------------------------------------------------------------------
// Naive Bayes
// ---------------------------------------------------------------------------------------------------------

const NB_FORMULA = [
  `${part("fx-post", "P(D\\mid e_1,\\dots,e_n)")}\\;${part("fx-post", "=")}\\;\\dfrac{${part("fx-prior", "P(D)")}\\,${part("fx-like", "\\prod_{i=1}^{n}P(e_i\\mid D)")}}{${part("fx-evidence", "\\sum_{d}P(d)\\prod_{i=1}^{n}P(e_i\\mid d)")}}`,
];

export function NaiveBayesBlocks() {
  const ex = useMemo(() => naiveBayesExample(), []);
  const [fluChain, notChain] = ex.chains;
  return (
    <div className="space-y-6">
      <MethodHeader n={1} title="Naive Bayes">
        Multiply the prior by each symptom likelihood, then normalize to 100%.
      </MethodHeader>

      <section className="space-y-3 border-t border-line pt-5" aria-label="Formula and symbols">
        <SectionLabel>Formula</SectionLabel>
        <AnimatedFormula
          formulas={NB_FORMULA}
          label="P of D given e1 to en equals P of D times the product of P of ei given D, divided by the sum over all d of the same product"
        />
        <TermList
          items={[
            { term: "P(D\\mid e_1,\\dots,e_n)", label: "Posterior", children: "updated probability." },
            { term: "P(D)", label: "Prior", children: "starting probability." },
            { term: "\\prod_{i=1}^{n}P(e_i\\mid D)", label: "Product", children: "multiply recorded symptom likelihoods." },
            { term: "\\sum_{d}P(d)\\prod_{i=1}^{n}P(e_i\\mid d)", label: "Sum", children: "total score across conditions." },
          ]}
        />
      </section>

      <section className="space-y-3 border-t border-line pt-5">
        <SectionLabel>Worked example · fever and cough</SectionLabel>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(280px,5fr)] xl:gap-8">
          <ol className="scroll-thin min-w-0 overflow-x-auto rounded-card border border-line bg-white px-4 py-1">
            <ExampleStep n={1} name="Prior" formula="P(D)" color={MATH_COLORS.prior}>
              <MathRow label="Flu" tex={`P(F)=${texNum(NB_EXAMPLE_INPUT.priorFlu)}`} />
              <MathRow label="Not flu" tex={`P(\\lnot F)=${texNum(1 - NB_EXAMPLE_INPUT.priorFlu)}`} />
            </ExampleStep>
            <ExampleStep n={2} name="Likelihood" formula={"P(e_i\\mid D)"} color={MATH_COLORS.likelihood}>
              <MathRow
                label="With flu"
                tex={`P(\\text{Fever}\\mid F)=${texNum(NB_EXAMPLE_INPUT.feverGivenFlu)},\\quad P(\\text{Cough}\\mid F)=${texNum(NB_EXAMPLE_INPUT.coughGivenFlu)}`}
              />
              <MathRow
                label="Without flu"
                tex={`P(\\text{Fever}\\mid \\lnot F)=${texNum(NB_EXAMPLE_INPUT.feverGivenNotFlu)},\\quad P(\\text{Cough}\\mid \\lnot F)=${texNum(NB_EXAMPLE_INPUT.coughGivenNotFlu)}`}
              />
            </ExampleStep>
            <ExampleStep n={3} name="Product" formula={"P(D)\\prod_i P(e_i\\mid D)"} color={MATH_COLORS.likelihood}>
              <MathRow
                label="Flu"
                tex={`${texNum(fluChain.start)}\\times ${texNum(fluChain.steps[0].factor)}\\times ${texNum(fluChain.steps[1].factor)}=\\mathbf{${texNum(fluChain.score)}}`}
              />
              <MathRow
                label="Not flu"
                tex={`${texNum(notChain.start)}\\times ${texNum(notChain.steps[0].factor)}\\times ${texNum(notChain.steps[1].factor)}=\\mathbf{${texNum(notChain.score)}}`}
              />
            </ExampleStep>
            <ExampleStep n={4} name="Sum" formula={"\\sum_d P(d)\\prod_i P(e_i\\mid d)"} color={MATH_COLORS.total}>
              <MathRow label="Total" tex={`${texNum(fluChain.score)}+${texNum(notChain.score)}=${texNum(ex.total)}`} />
            </ExampleStep>
            <ExampleStep n={5} name="Posterior" formula={"P(D\\mid e_1,\\dots,e_n)"} color={MATH_COLORS.posterior}>
              <MathRow strong label="Flu" tex={`\\dfrac{${texNum(fluChain.score)}}{${texNum(ex.total)}}=${ex.posteriorFlu.toFixed(4)}`} />
              <MathRow strong label="Not flu" tex={`\\dfrac{${texNum(notChain.score)}}{${texNum(ex.total)}}=${ex.posteriorNotFlu.toFixed(4)}`} />
            </ExampleStep>
          </ol>

          <ResultBars
            items={[
              { label: <>{flu}</>, value: ex.posteriorFlu, color: DISEASE_COLORS.influenza.base },
              { label: <>Not flu</>, value: ex.posteriorNotFlu, color: DISEASE_COLORS.other.base },
            ]}
          />
        </div>
      </section>

      <p className="border-t border-line pt-4 text-base text-ink">
        <span className="font-bold">Assumption:</span> symptoms are independent given the condition, and unknown risk factors are skipped.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------
// Bayesian network
// ---------------------------------------------------------------------------------------------------------

const BN_FORMULAS = [
  `${part("fx-joint", "P(X_1,\\dots,X_n)")}\\;${part("fx-joint", "=")}\\;${part("fx-product", "\\prod_{i=1}^{n}")}\\,${part("fx-cpt", "P\\big(X_i\\mid \\mathrm{parents}(X_i)\\big)")}`,
  `${part("fx-post", "P(D\\mid \\mathbf{e})")}\\;${part("fx-post", "=")}\\;${part("fx-alpha", "\\alpha")}\\,${part("fx-hidden", "\\sum_{\\mathbf{h}}")}\\,${part("fx-bnjoint", "P(D,\\mathbf{e},\\mathbf{h})")}`,
];

function NetworkSketch() {
  const i = BN_EXAMPLE_INPUT;
  const node = (title: ReactNode, lines: string[]) => (
    <div className="min-w-[170px] flex-1 rounded-card border border-line-strong bg-white p-3.5 text-center">
      <p className="text-base font-bold text-ink">{title}</p>
      <ul className="mt-1.5 space-y-0.5">
        {lines.map((l) => (
          <li key={l} className="num text-base font-medium text-ink">
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
  const arrow = (
    <span aria-hidden="true" className="self-center px-1 text-2xl font-light text-accent md:px-2">
      →
    </span>
  );
  return (
    <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
      {node("Vaccinated", [`P(yes) = ${i.pVaccinated.toFixed(2)}`])}
      {arrow}
      {node(flu, [
        `P(Flu | yes) = ${i.pFluGivenVaccinated.toFixed(2)}`,
        `P(Flu | no) = ${i.pFluGivenUnvaccinated.toFixed(2)}`,
      ])}
      {arrow}
      {node(fever, [
        `P(Fever | Flu) = ${i.pFeverGivenFlu.toFixed(2)}`,
        `P(Fever | not Flu) = ${i.pFeverGivenNotFlu.toFixed(2)}`,
      ])}
    </div>
  );
}

export function BayesNetBlocks() {
  const ex = useMemo(() => bayesNetExample(), []);
  const i = BN_EXAMPLE_INPUT;
  const fluRows = ex.rows.filter((r) => r.flu);
  const notFluRows = ex.rows.filter((r) => !r.flu);
  return (
    <div className="space-y-6">
      <MethodHeader n={2} title="Bayesian network">
        Score the causal graph from risk factors to condition to symptoms, summing over hidden variables.
      </MethodHeader>

      <section className="space-y-3 border-t border-line pt-5" aria-label="Formula and symbols">
        <SectionLabel>Formula</SectionLabel>
        <AnimatedFormula
          formulas={BN_FORMULAS}
          label="The joint probability is the product over all variables of P of Xi given its parents. The query P of D given e equals alpha times the sum over hidden variables of the joint."
        />
        <TermList
          items={[
            { term: "P(X_1,\\dots,X_n)", label: "Joint", children: "probability of a full assignment." },
            { term: "\\prod_{i=1}^{n}P\\big(X_i\\mid \\mathrm{parents}(X_i)\\big)", label: "Product", children: "multiply each node given its parents." },
            { term: "\\mathrm{parents}(X_i)", label: "Parents", children: "direct inputs to node Xᵢ." },
            { term: "\\alpha\\sum_{\\mathbf{h}}P(D,\\mathbf{e},\\mathbf{h})", label: "Hidden sum", children: "sum over hidden h; α normalizes." },
          ]}
        />
      </section>

      <section className="space-y-3 border-t border-line pt-5">
        <SectionLabel>Worked example · {fever} observed, vaccination hidden</SectionLabel>
        <NetworkSketch />
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(280px,5fr)] xl:gap-8">
          <ol className="scroll-thin min-w-0 overflow-x-auto rounded-card border border-line bg-white px-4 py-1">
            <ExampleStep n={1} name="Prior" formula="P(X_i)" color={MATH_COLORS.prior}>
              <MathRow label="Vaccinated" tex={`P(V)=${texNum(i.pVaccinated)},\\quad P(\\lnot V)=${texNum(1 - i.pVaccinated)}`} />
            </ExampleStep>
            <ExampleStep n={2} name="Parents" formula={"P(X_i\\mid \\mathrm{parents}(X_i))"} color={MATH_COLORS.product}>
              <MathRow
                label="Flu | vaccination"
                tex={`P(F\\mid V)=${texNum(i.pFluGivenVaccinated)},\\quad P(F\\mid \\lnot V)=${texNum(i.pFluGivenUnvaccinated)}`}
              />
              <MathRow
                label="Fever | flu"
                tex={`P(\\text{Fever}\\mid F)=${texNum(i.pFeverGivenFlu)},\\quad P(\\text{Fever}\\mid \\lnot F)=${texNum(i.pFeverGivenNotFlu)}`}
              />
            </ExampleStep>
            <ExampleStep n={3} name="Joint" formula={"\\prod_i P(X_i\\mid \\mathrm{parents}(X_i))"} color={MATH_COLORS.posterior}>
              {ex.rows.map((r) => (
                <MathRow
                  key={`${r.vaccinated}-${r.flu}`}
                  label={`${r.vaccinated ? "V" : "¬V"}, ${r.flu ? "Flu" : "Not flu"}`}
                  tex={`${texNum(r.pV)}\\times ${texNum(r.pFlu)}\\times ${texNum(r.pFever)}=${texNum(r.joint)}`}
                />
              ))}
            </ExampleStep>
            <ExampleStep n={4} name="Sum" formula={"\\sum_{\\mathbf{h}}P(D,\\mathbf{e},\\mathbf{h})"} color={MATH_COLORS.risk}>
              <MathRow label="Flu" tex={`${fluRows.map((r) => texNum(r.joint)).join("+")}=\\mathbf{${texNum(ex.sumFlu)}}`} />
              <MathRow label="Not flu" tex={`${notFluRows.map((r) => texNum(r.joint)).join("+")}=\\mathbf{${texNum(ex.sumNotFlu)}}`} />
              <MathRow label="Total" tex={`${texNum(ex.sumFlu)}+${texNum(ex.sumNotFlu)}=${texNum(ex.total)}`} />
            </ExampleStep>
            <ExampleStep n={5} name="Posterior" formula={"P(D\\mid\\mathbf{e})=\\alpha\\sum_{\\mathbf{h}}P(D,\\mathbf{e},\\mathbf{h})"} color={MATH_COLORS.posterior}>
              <MathRow strong label="Flu" tex={`\\dfrac{${texNum(ex.sumFlu)}}{${texNum(ex.total)}}=${ex.posteriorFlu.toFixed(4)}`} />
              <MathRow strong label="Not flu" tex={`\\dfrac{${texNum(ex.sumNotFlu)}}{${texNum(ex.total)}}=${ex.posteriorNotFlu.toFixed(4)}`} />
            </ExampleStep>
          </ol>

          <ResultBars
            items={[
              { label: <>{flu}</>, value: ex.posteriorFlu, color: DISEASE_COLORS.influenza.base },
              { label: <>Not flu</>, value: ex.posteriorNotFlu, color: DISEASE_COLORS.other.base },
            ]}
          />
        </div>
      </section>

      <p className="border-t border-line pt-4 text-base text-ink">
        <span className="font-bold">Assumption:</span> each node depends only on its parents, and unknown risk factors are summed out.
      </p>
    </div>
  );
}
