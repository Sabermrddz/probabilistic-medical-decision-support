"use client";

import { useMemo } from "react";
import { Panel, PanelHeading } from "@/components/ui/Panel";
import { RISK_FACTOR_IDS, emptyEvidence, emptyProfile, type Profile } from "@/lib/ids";
import { infer } from "@/lib/inference";
import { MODEL, provenanceStats, RAW_MODEL } from "@/lib/model";
import { Heatmap } from "./Heatmap";
import { NetworkGraph } from "./NetworkGraph";

export function ModelExplorer() {
  const stats = provenanceStats();
  const profileExample = useMemo(() => {
    const symptoms = emptyEvidence();
    const unknownProfile = emptyProfile();
    const olderProfile: Profile = { ...unknownProfile, age: "older" };
    return {
      naiveBayes: {
        before: infer(MODEL, { symptoms, profile: unknownProfile }, "naive-bayes").posterior.pneumonia,
        after: infer(MODEL, { symptoms, profile: olderProfile }, "naive-bayes").posterior.pneumonia,
      },
      bayesianNetwork: {
        before: infer(MODEL, { symptoms, profile: unknownProfile }, "bayesian-network").posterior.pneumonia,
        after: infer(MODEL, { symptoms, profile: olderProfile }, "bayesian-network").posterior.pneumonia,
      },
    };
  }, []);
  return (
    <div className="space-y-5">
      <Panel className="p-7 md:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Model explorer</p>
        <h1 className="mt-1 max-w-[22ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold">What the model believes, cell by cell</h1>
        <p className="mt-4 max-w-[62ch] text-lg text-ink">
          Eleven outcomes, twenty-one symptoms and six risk factors. All <span className="num font-semibold">{stats.total}</span> values live in <code className="num rounded bg-mist px-1.5 py-0.5 text-base">model.json</code> and are validated on load.
        </p>
      </Panel>

      <Panel className="p-5 md:p-6">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Patient profile data</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">Population weights</h2>
            <p className="mt-1 text-sm leading-6 text-body">Model weights used when a profile fact is unknown.</p>
          </div>
          <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {RISK_FACTOR_IDS.map((factor) => {
              const data = RAW_MODEL.riskFactors[factor];
              return (
                <div key={factor} className="min-w-0 border-b border-line/70 pb-2 last:border-b-0">
                  <p className="text-sm font-semibold text-ink">{data.label}</p>
                  <p className="text-sm leading-5 text-body">
                    {data.states.map((state) => `${state.label} ${(data.population[state.id].value * 100).toFixed(0)}%`).join(" · ")}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="border-t border-line pt-4 lg:col-span-12">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Example · no symptoms recorded</p>
            <p className="mt-1 text-sm text-body">P(Pneumonia), no symptoms: all facts unknown, then age set to Older adult.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-card border border-line bg-mist p-3.5">
                <p className="text-sm font-semibold text-ink">Naive Bayes</p>
                <p className="mt-1 text-sm text-body">Known facts adjust priors; unknown facts are skipped.</p>
                <p className="num mt-1 font-semibold text-ink">{(profileExample.naiveBayes.before * 100).toFixed(1)}% → {(profileExample.naiveBayes.after * 100).toFixed(1)}%</p>
              </div>
              <div className="rounded-card border border-line bg-mist p-3.5">
                <p className="text-sm font-semibold text-ink">Bayesian network</p>
                <p className="mt-1 text-sm text-body">Facts condition Disease; unknown facts are weighted by population, and combinations can interact.</p>
                <p className="num mt-1 font-semibold text-ink">{(profileExample.bayesianNetwork.before * 100).toFixed(1)}% → {(profileExample.bayesianNetwork.after * 100).toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <Panel className="relative left-1/2 w-[calc(100vw-24px)] max-w-[1500px] -translate-x-1/2 p-5 md:w-[calc(100vw-48px)] md:p-8">
        <PanelHeading eyebrow="Likelihoods" title="How often each symptom appears, by condition" />
        <p className="mb-5 mt-2 max-w-[70ch] text-base text-body">Each cell is P(symptom | condition). Darker means the symptom is more typical of that condition. The top row shows the prior.</p>
        <Heatmap />
      </Panel>

      <Panel className="relative left-1/2 w-[calc(100vw-24px)] max-w-[1500px] -translate-x-1/2 p-5 md:w-[calc(100vw-48px)] md:p-8">
        <PanelHeading eyebrow="Bayesian network" title="Risk factors → Disease → symptoms" />
        <p className="mb-5 mt-2 max-w-[70ch] text-base text-body">Six risk factors are the parents of Disease, and each symptom is a child of Disease. Select a node to open its conditional probability table.</p>
        <NetworkGraph />
      </Panel>
    </div>
  );
}
