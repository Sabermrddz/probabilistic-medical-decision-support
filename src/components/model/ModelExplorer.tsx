"use client";

import { Panel, PanelHeading } from "@/components/ui/Panel";
import { provenanceStats } from "@/lib/model";
import { Heatmap } from "./Heatmap";
import { NetworkGraph } from "./NetworkGraph";

export function ModelExplorer() {
  const stats = provenanceStats();
  return (
    <div className="space-y-5">
      <Panel className="p-7 md:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Model explorer</p>
        <h1 className="mt-1 max-w-[22ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold">What the model believes, cell by cell</h1>
        <p className="mt-4 max-w-[62ch] text-lg text-ink">
          Eleven outcomes, twenty-one symptoms and six risk factors. All <span className="num font-semibold">{stats.total}</span> values live in <code className="num rounded bg-mist px-1.5 py-0.5 text-base">model.json</code> and are validated on load.
        </p>
      </Panel>

      <Panel className="p-5 md:p-8">
        <PanelHeading eyebrow="Likelihoods" title="How often each symptom appears, by condition" />
        <p className="mb-5 mt-2 max-w-[70ch] text-base text-body">Each cell is P(symptom | condition). Darker means the symptom is more typical of that condition. The top row shows the prior.</p>
        <Heatmap />
      </Panel>

      <Panel className="p-5 md:p-8">
        <PanelHeading eyebrow="Bayesian network" title="Risk factors → Disease → symptoms" />
        <p className="mb-5 mt-2 max-w-[70ch] text-base text-body">Six risk factors are the parents of Disease, and each symptom is a child of Disease. Select a node to open its conditional probability table.</p>
        <NetworkGraph />
      </Panel>
    </div>
  );
}
