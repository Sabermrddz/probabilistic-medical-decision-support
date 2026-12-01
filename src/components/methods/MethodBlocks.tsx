"use client";

import { useMemo, type ReactNode } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { Tex } from "@/components/ui/Tex";
import { DISEASE_COLORS } from "@/lib/colors";
import { texNum } from "@/lib/format";
import { bayesNetExample, naiveBayesExample } from "@/lib/inference";
import { AnimatedFormula, part } from "./AnimatedFormula";

export function Block({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-line py-7 first:border-t-0 first:pt-0 md:grid-cols-[190px_1fr] md:gap-8">
      <h3 className="flex items-start gap-3 font-display text-xl font-semibold text-ink md:text-2xl">
        <span className="num mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-base font-bold text-white">{n}</span>
        {title}
      </h3>
      <div className="min-w-0 space-y-4 text-lg leading-8 text-ink">{children}</div>
    </section>
  );
}

function LegendItem({ color, tex, name, children }: { color: string; tex: string; name: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[14px_1fr] gap-x-3 rounded-card border border-line bg-white p-3.5">
      <span className="mt-1.5 h-3.5 w-3.5 rounded-[5px]" style={{ backgroundColor: color }} aria-hidden="true" />
      <div>
        <p className="text-base font-bold text-ink">{name}</p>
        <div className="my-1 overflow-x-auto" style={{ color }}>
          <Tex tex={tex} />
        </div>
        <p className="text-base leading-6 text-body">{children}</p>
      </div>
    </li>
  );
}

function Row({ label, tex, strong }: { label: ReactNode; tex: string; strong?: boolean }) {
  return (
    <div className="grid items-center gap-x-4 gap-y-1 border-b border-line/70 py-2.5 sm:grid-cols-[minmax(170px,240px)_1fr]">
      <span className="text-base text-body">{label}</span>
      <div className={strong ? "font-bold" : ""}>
        <Tex tex={tex} />
      </div>
    </div>
  );
}

function ResultBars({ items }: { items: Array<{ label: ReactNode; value: number; color: string }> }) {
  return (
    <ul className="space-y-3 rounded-card border border-line bg-mist p-4" aria-label="Result">
      {items.map((it, i) => (
        <li key={i}>
          <div className="flex items-baseline justify-between text-base font-semibold text-ink">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: it.color }} aria-hidden="true" />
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
  );
}

const flu = <DiseaseHint id="influenza">Flu</DiseaseHint>;
const fever = <SymptomHint id="fever" />;
const cough = <SymptomHint id="cough" />;

// ---------------------------------------------------------------------------------------------------------
// Naive Bayes
// ---------------------------------------------------------------------------------------------------------

const NB_FORMULA = [
  `${part("fx-post", "P(D\\mid e_1,\\dots,e_n)")}\\;${part("fx-post", "=")}\\;\\dfrac{${part("fx-prior", "P(D)")}\\,${part("fx-like", "\\prod_{i=1}^{n}P(e_i\\mid D)")}}{${part("fx-evidence", "\\sum_{d}P(d)\\prod_{i=1}^{n}P(e_i\\mid d)")}}`,
];

export function NaiveBayesBlocks() {
  const ex = useMemo(naiveBayesExample, []);
  const [fluChain, notChain] = ex.chains;
  return (
    <div>
      <Block n={1} title="In one line">
        <p className="font-display text-2xl font-semibold leading-9 text-ink md:text-[28px]">Naive Bayes multiplies how typical each symptom is for a disease, then rescales so all diseases add up to 100%.</p>
      </Block>

      <Block n={2} title="The formula">
        <AnimatedFormula formulas={NB_FORMULA} label="P of D given e1 to en equals P of D times the product of P of ei given D, divided by the sum over all d of the same product" />
        <ul className="grid gap-3 md:grid-cols-2" aria-label="What each part means">
          <LegendItem color="#4F46E5" tex="P(D\mid e_1,\dots,e_n)" name="Posterior: the answer">
            How likely the disease is after seeing the symptoms.
          </LegendItem>
          <LegendItem color="#2563EB" tex="P(D)" name="Prior: the starting point">
            How common the disease is before looking at any symptom.
          </LegendItem>
          <LegendItem color="#0D9488" tex="\prod_{i=1}^{n}P(e_i\mid D)" name="Likelihood: the fit">
            How often each symptom shows up in people with this disease, multiplied together.
          </LegendItem>
          <LegendItem color="#475569" tex="\sum_{d}P(d)\prod_{i}P(e_i\mid d)" name="Evidence: the scale">
            The same product for every disease, added up. Dividing by it makes all answers total 100%.
          </LegendItem>
        </ul>
      </Block>

      <Block n={3} title="In simple English">
        <p>Think of each disease as a suspect. First, we ask how common each suspect is. Then we ask how often that disease causes {fever}. And how often it causes {cough}.</p>
        <p>We multiply those answers together. The disease that explains the symptoms best gets the biggest number. Last, we shrink all the numbers so they add up to 100%.</p>
        <p>If a symptom is unknown, we leave it out. If it is absent, we use “one minus” its usual chance.</p>
      </Block>

      <Block n={4} title="A small example">
        <p>
          Someone has {fever} and a {cough}. About 10 in 100 people have the {flu}. In people with flu, fever shows up 80% of the time and cough 70%. In people without flu, fever shows up 10% of the time and cough 20%.
        </p>
        <div className="rounded-card border border-line bg-white px-4 py-1">
          <Row label={<>Start: chance of {flu}</>} tex={`P(\\text{Flu})=${texNum(fluChain.start)}`} />
          <Row label={<>Multiply by {fever}</>} tex={`${texNum(fluChain.steps[0].before)}\\times ${texNum(fluChain.steps[0].factor)}=${texNum(fluChain.steps[0].after)}`} />
          <Row label={<>Multiply by {cough}</>} tex={`${texNum(fluChain.steps[1].before)}\\times ${texNum(fluChain.steps[1].factor)}=\\mathbf{${texNum(fluChain.steps[1].after)}}`} />
          <Row label={<>Start: chance of not {flu}</>} tex={`P(\\text{not Flu})=${texNum(notChain.start)}`} />
          <Row label={<>Multiply by {fever}</>} tex={`${texNum(notChain.steps[0].before)}\\times ${texNum(notChain.steps[0].factor)}=${texNum(notChain.steps[0].after)}`} />
          <Row label={<>Multiply by {cough}</>} tex={`${texNum(notChain.steps[1].before)}\\times ${texNum(notChain.steps[1].factor)}=\\mathbf{${texNum(notChain.steps[1].after)}}`} />
          <Row label="Add both scores" tex={`${texNum(fluChain.score)}+${texNum(notChain.score)}=${texNum(ex.total)}`} />
          <Row strong label="Divide to get the answer" tex={`P(\\text{Flu}\\mid\\text{Fever, Cough})=\\dfrac{${texNum(fluChain.score)}}{${texNum(ex.total)}}=${ex.posteriorFlu.toFixed(4)}`} />
        </div>
        <ResultBars
          items={[
            { label: <>{flu}</>, value: ex.posteriorFlu, color: DISEASE_COLORS.influenza.base },
            { label: <>Not flu</>, value: ex.posteriorNotFlu, color: DISEASE_COLORS.other.base },
          ]}
        />
      </Block>

      <Block n={5} title="Assumptions">
        <p>Symptoms are independent once the disease is known, and exactly one condition (or “other”) is present.</p>
      </Block>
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
  const node = (title: ReactNode, lines: string[]) => (
    <div className="min-w-[170px] flex-1 rounded-card border border-line-strong bg-white p-3.5 text-center">
      <p className="text-base font-bold text-ink">{title}</p>
      <ul className="mt-1.5 space-y-0.5">
        {lines.map((l) => (
          <li key={l} className="num text-sm text-body">
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
  const arrow = <span aria-hidden="true" className="px-1 text-3xl font-light text-accent md:px-3">→</span>;
  return (
    <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
      {node("Vaccinated", ["P(yes) = 0.6"])}
      {arrow}
      {node(flu, ["P(Flu | vaccinated) = 0.05", "P(Flu | not vaccinated) = 0.20"])}
      {arrow}
      {node(fever, ["P(Fever | Flu) = 0.8", "P(Fever | not Flu) = 0.1"])}
    </div>
  );
}

export function BayesNetBlocks() {
  const ex = useMemo(bayesNetExample, []);
  const sums = [
    { label: "Flu", rows: ex.rows.filter((r) => r.flu), total: ex.sumFlu },
    { label: "Not flu", rows: ex.rows.filter((r) => !r.flu), total: ex.sumNotFlu },
  ];
  return (
    <div>
      <Block n={1} title="In one line">
        <p className="font-display text-2xl font-semibold leading-9 text-ink md:text-[28px]">A Bayesian network draws which facts cause which, then adds up every way the unknowns could play out.</p>
      </Block>

      <Block n={2} title="The formula">
        <AnimatedFormula formulas={BN_FORMULAS} label="The joint probability is the product over all variables of P of Xi given its parents. The query P of D given e equals alpha times the sum over hidden variables of the joint." />
        <ul className="grid gap-3 md:grid-cols-2" aria-label="What each part means">
          <LegendItem color="#4F46E5" tex="P(X_1,\dots,X_n)" name="Joint: the whole picture">
            The chance of one complete story: every fact and every symptom at once.
          </LegendItem>
          <LegendItem color="#0D9488" tex="\prod_{i=1}^{n}" name="Product: chain the links">
            Multiply one number per node in the network.
          </LegendItem>
          <LegendItem color="#D97706" tex="P(X_i\mid \mathrm{parents}(X_i))" name="CPT entry: one link">
            How likely a node is, given only the nodes that point to it.
          </LegendItem>
          <LegendItem color="#4F46E5" tex="P(D\mid \mathbf{e})" name="Query: the answer">
            How likely the disease is, given the evidence we saw.
          </LegendItem>
          <LegendItem color="#7C3AED" tex="\sum_{\mathbf{h}}" name="Hidden sum: the unknowns">
            Add up over every value of the things we did not observe.
          </LegendItem>
          <LegendItem color="#475569" tex="\alpha" name="Alpha: the rescaler">
            A single number that makes all the answers add up to 100%.
          </LegendItem>
        </ul>
      </Block>

      <Block n={3} title="In simple English">
        <p>Picture a family tree of facts. Age, smoking, vaccination, season, weight and family history sit at the top. They push the chance of each disease up or down. The disease then causes the symptoms below it, such as {fever}.</p>
        <p>To get an answer, we try every possible combination of the facts we do not know. For each one, we multiply the chances along the tree. Then we add them all up and rescale to 100%.</p>
        <p>Because facts can team up, the network can notice things that simple multiplication misses.</p>
      </Block>

      <Block n={4} title="A small example">
        <p>
          Three nodes: Vaccinated → {flu} → {fever}. We see a {fever}. We do not know whether the person is vaccinated, so that is the hidden variable. What is the chance of flu?
        </p>
        <NetworkSketch />
        <p>Enumerate every combination of Vaccinated and Flu. Each row is the product of three table entries.</p>
        <div className="rounded-card border border-line bg-white px-4 py-1">
          {ex.rows.map((r) => (
            <Row
              key={`${r.vaccinated}-${r.flu}`}
              label={
                <>
                  {r.vaccinated ? "Vaccinated" : "Not vaccinated"}, {r.flu ? "flu" : "no flu"}
                </>
              }
              tex={`${texNum(r.pV)}\\times ${texNum(r.pFlu)}\\times ${texNum(r.pFever)}=${texNum(r.joint)}`}
            />
          ))}
          {sums.map((s) => (
            <Row key={s.label} label={`Add the ${s.label.toLowerCase()} rows`} tex={`${s.rows.map((r) => texNum(r.joint)).join("+")}=\\mathbf{${texNum(s.total)}}`} />
          ))}
          <Row label="Add both sums" tex={`${texNum(ex.sumFlu)}+${texNum(ex.sumNotFlu)}=${texNum(ex.total)}`} />
          <Row strong label="Divide to get the answer" tex={`P(\\text{Flu}\\mid\\text{Fever})=\\dfrac{${texNum(ex.sumFlu)}}{${texNum(ex.total)}}=${ex.posteriorFlu.toFixed(4)}`} />
        </div>
        <ResultBars
          items={[
            { label: <>{flu}</>, value: ex.posteriorFlu, color: DISEASE_COLORS.influenza.base },
            { label: <>Not flu</>, value: ex.posteriorNotFlu, color: DISEASE_COLORS.other.base },
          ]}
        />
      </Block>

      <Block n={5} title="Assumptions">
        <p>Each symptom depends only on the disease, and the risk factors are the only parents of the disease. Unknown risk factors are averaged using how common they are in the population.</p>
      </Block>
    </div>
  );
}
