"use client";

import { useMemo, useState } from "react";
import { ComparisonView } from "@/components/charts/ComparisonView";
import { DonutChart } from "@/components/charts/DonutChart";
import { HistoryChart } from "@/components/charts/HistoryChart";
import { PosteriorBars } from "@/components/charts/PosteriorBars";
import { WhyPanel } from "@/components/charts/WhyPanel";
import { DiseaseHint } from "@/components/hint/TermHint";
import { Button } from "@/components/ui/Button";
import { Counter, pctFormat } from "@/components/ui/Counter";
import { Panel, PanelHeading } from "@/components/ui/Panel";
import { DISEASE_COLORS, riskBand } from "@/lib/colors";
import { useInference } from "@/lib/hooks";
import { METHOD_LABEL, type Method, type SymptomId, type SymptomState } from "@/lib/ids";
import { compareMethods, decide, historyByOrder, nextQuestion, type Evidence } from "@/lib/inference";
import { MODEL } from "@/lib/model";
import { DecisionPanel, NextQuestionPanel } from "./DecisionPanel";
import { MathBreakdown } from "./MathBreakdown";
import { METHOD_BLURB, MethodToggle } from "./MethodToggle";

interface Props {
  evidence: Evidence;
  order: SymptomId[];
  method: Method;
  onMethodChange: (m: Method) => void;
  onAnswer?: (s: SymptomId, st: SymptomState) => void;
  mathOpen?: boolean;
  onMathOpenChange?: (o: boolean) => void;
  slug?: string;
}

/** Everything shown for one patient: headline, decision support, charts, comparison and math breakdown. */
export function ResultsDashboard({ evidence, order, method, onMethodChange, onAnswer, mathOpen, onMathOpenChange, slug }: Props) {
  const result = useInference(evidence, method);
  const compare = useMemo(() => compareMethods(MODEL, evidence), [evidence]);
  const history = useMemo(() => historyByOrder(MODEL, evidence, method, order), [evidence, method, order]);
  const decision = useMemo(() => decide(result, evidence.symptoms), [result, evidence.symptoms]);
  const question = useMemo(() => nextQuestion(MODEL, result, evidence.symptoms), [result, evidence.symptoms]);
  const [showAll, setShowAll] = useState(false);

  const top = result.ranking[0];
  const second = result.ranking[1];
  const band = riskBand(top.p);
  const answered = result.observed.length;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel id="diagnosis-most-likely" className="relative scroll-mt-28 overflow-hidden p-6 md:p-8 lg:col-span-7">
        <span className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: DISEASE_COLORS[top.id].base }} aria-hidden="true" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Most likely</p>
            <h2 className="mt-1 font-display text-4xl font-semibold md:text-5xl" style={{ color: DISEASE_COLORS[top.id].ink }}>
              <DiseaseHint id={top.id} />
            </h2>
          </div>
          <div className="text-left sm:text-right">
            <Counter value={top.p} format={pctFormat(1)} className="text-5xl font-bold text-ink" />
            <p className="mt-1 flex items-center gap-2 text-base font-semibold text-ink sm:justify-end">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: band.color }} aria-hidden="true" />
              {band.label}
            </p>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          Most likely {top.id.replace(/-/g, " ")} at {(top.p * 100).toFixed(1)} percent using {METHOD_LABEL[method]}.
        </p>
        <p className="mt-4 text-lg text-ink">
          {answered === 0 ? "No symptoms answered yet, so this is the starting estimate from the profile." : `From ${answered} answered symptom${answered === 1 ? "" : "s"} using ${METHOD_LABEL[method]}.`} Runner-up: <DiseaseHint id={second.id} /> at{" "}
          <span className="num font-semibold">{(second.p * 100).toFixed(1)}%</span>.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <MethodToggle value={method} onChange={onMethodChange} />
        </div>
        <p className="mt-3 max-w-[62ch] text-base text-body">{METHOD_BLURB[method]}</p>
      </Panel>

      <Panel className="space-y-6 p-6 lg:col-span-5">
        <DecisionPanel decision={decision} />
        <div className="border-t border-line pt-5">
          <NextQuestionPanel question={question} onAnswer={onAnswer} />
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-7">
        <PanelHeading eyebrow="Ranking" title="Posterior probability by condition">
          <p className="text-sm text-body">
            <span className="mr-1 inline-block h-3 w-[3px] translate-y-0.5 rounded-full bg-ink" aria-hidden="true" /> tick = prior before symptoms
          </p>
        </PanelHeading>
        <PosteriorBars ranking={result.ranking} limit={showAll ? undefined : 6} prior={result.adjustedPrior} className="mt-5" />
        <div className="mt-4">
          <Button variant="ghost" size="sm" magnetic={false} onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show top 6 only" : "Show all 11"}
          </Button>
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-5">
        <PanelHeading eyebrow="Distribution" title="Where the probability sits" />
        <div className="mt-4">
          <DonutChart posterior={result.posterior} title="Posterior distribution across all conditions" />
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-12">
        <PanelHeading eyebrow="Over time" title="How the leaders move as each symptom is added" />
        <div className="mt-4">
          <HistoryChart points={history} final={result.ranking} />
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-5">
        <PanelHeading eyebrow="Why this result?" title="What pushed it up or down" />
        <div className="mt-4">
          <WhyPanel result={result} />
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-7">
        <PanelHeading eyebrow="Two methods" title="Naive Bayes vs Bayesian network" />
        <div className="mt-4">
          <ComparisonView rows={compare.rows} />
        </div>
      </Panel>

      <Panel className="p-6 lg:col-span-12">
        <MathBreakdown result={result} onMethodChange={onMethodChange} open={mathOpen} onOpenChange={onMathOpenChange} slug={slug} />
      </Panel>
    </div>
  );
}
