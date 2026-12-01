"use client";

import { useState } from "react";
import { Collapsible } from "@/components/ui/Collapsible";
import { Panel } from "@/components/ui/Panel";
import { Tabs, panelId, tabId } from "@/components/ui/Tabs";
import { provenanceStats, RAW_MODEL } from "@/lib/model";
import { BayesNetBlocks, NaiveBayesBlocks } from "./MethodBlocks";

type Which = "naive-bayes" | "bayesian-network";

export function SourcesPanel() {
  const stats = provenanceStats();
  const sources = Object.entries(RAW_MODEL.sources).filter(([id]) => id !== "expert-estimate");
  return (
    <Panel className="p-6 md:p-8">
      <Collapsible title="Where the numbers come from" subtitle={`${stats.total} values: ${stats.published} rounded from published ranges, ${stats.estimated} working estimates`}>
        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {sources.map(([id, s]) => (
            <li key={id} className="text-base leading-6">
              <span className="font-semibold text-ink">{s.publisher}</span> <span className="text-body">— {s.label}</span>
              {s.url && (
                <>
                  {" "}
                  <a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-accent-ink underline underline-offset-4 hover:text-accent">
                    open
                  </a>
                </>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-base text-body">Values marked as estimates in the Model explorer are working figures that can be replaced with local data in <code className="num rounded bg-mist px-1.5 py-0.5 text-sm">src/data/model.json</code>.</p>
      </Collapsible>
    </Panel>
  );
}

export function MethodsView() {
  const [tab, setTab] = useState<Which>("naive-bayes");
  return (
    <div className="space-y-5">
      <Panel className="p-7 md:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Methods</p>
        <h1 className="mt-1 max-w-[20ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold">Two ways to turn symptoms into probabilities</h1>
        <p className="mt-4 max-w-[60ch] text-lg text-ink">MediBayes uses exactly two methods. Read each one below: formula, plain words, then a worked example with real numbers.</p>
      </Panel>

      <Panel className="p-4 pb-8 md:p-8">
        <Tabs
          idPrefix="methods"
          label="Method"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "naive-bayes", label: "Naive Bayes" },
            { value: "bayesian-network", label: "Bayesian network" },
          ]}
        />
        <div role="tabpanel" id={panelId("methods", tab)} aria-labelledby={tabId("methods", tab)} tabIndex={0} className="pt-7 outline-none">
          {tab === "naive-bayes" ? <NaiveBayesBlocks /> : <BayesNetBlocks />}
        </div>
      </Panel>

      <SourcesPanel />
    </div>
  );
}
