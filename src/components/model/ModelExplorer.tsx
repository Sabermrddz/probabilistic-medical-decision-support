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
        <div className="mt-4 max-w-[72ch] space-y-3">
          <p className="text-lg font-semibold text-ink">The model requires three types of probability data:</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-card border border-line bg-gradient-to-br from-blue-50 to-white p-4">
              <p className="num text-sm font-bold text-blue-700">P(Disease)</p>
              <p className="mt-1 text-sm text-body">Prior probability of each disease</p>
              <p className="mt-2 text-xs text-muted">11 values</p>
            </div>
            <div className="rounded-card border border-line bg-gradient-to-br from-teal-50 to-white p-4">
              <p className="num text-sm font-bold text-teal-700">P(Symptom | Disease)</p>
              <p className="mt-1 text-sm text-body">Likelihood of symptoms given disease</p>
              <p className="mt-2 text-xs text-muted">231 values (11×21)</p>
            </div>
            <div className="rounded-card border border-line bg-gradient-to-br from-amber-50 to-white p-4">
              <p className="num text-sm font-bold text-amber-700">P(Risk | Disease)</p>
              <p className="mt-1 text-sm text-body">Risk factor multipliers for each disease</p>
              <p className="mt-2 text-xs text-muted">176 values (11×16)</p>
            </div>
          </div>
        </div>
      </Panel>

      <Panel className="p-5 md:p-6">
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Patient profile data</p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink">Population weights</h2>
            <p className="mt-1 text-base leading-6 text-body">Population share for each profile value.</p>
          </div>

          {/* Colorful table format */}
          <div className="overflow-x-auto rounded-card border border-line bg-gradient-to-br from-white to-[#F8FBFF]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-accent/10 to-accent/5">
                  <th className="border-b-2 border-accent/20 px-4 py-3 text-left text-sm font-bold text-accent-ink">Risk Factor</th>
                  <th className="border-b-2 border-accent/20 px-4 py-3 text-left text-sm font-bold text-accent-ink">Prior Probability</th>
                </tr>
              </thead>
              <tbody>
                {RISK_FACTOR_IDS.map((factor, idx) => {
                  const data = RAW_MODEL.riskFactors[factor];
                  const bgColor = idx % 2 === 0 ? "bg-white" : "bg-[#F6FAFF]";
                  return (
                    <tr key={factor} className={`${bgColor} transition-colors hover:bg-accent/5`}>
                      <td className="border-b border-line/30 px-4 py-3.5 text-sm font-semibold text-ink">{data.label}</td>
                      <td className="border-b border-line/30 px-4 py-3.5 text-sm text-body">
                        {data.states.map((state, idx) => (
                          <span key={state.id} className="inline-flex items-center">
                            <span className="rounded-full bg-accent/10 px-2 py-0.5">
                              <span className="num font-bold text-accent">P({state.label}) = {data.population[state.id].value.toFixed(2)}</span>
                            </span>
                            {idx < data.states.length - 1 && <span className="mx-1 text-muted">·</span>}
                          </span>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Panel>

      <Panel className="relative p-3 sm:p-5 md:p-6 lg:left-1/2 lg:w-[calc(100vw-48px)] lg:max-w-[1500px] lg:-translate-x-1/2 lg:p-8">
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
