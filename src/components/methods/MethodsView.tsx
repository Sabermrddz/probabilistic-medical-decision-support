"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Collapsible } from "@/components/ui/Collapsible";
import { Panel } from "@/components/ui/Panel";
import { provenanceStats, RAW_MODEL } from "@/lib/model";
import { BayesNetBlocks, NaiveBayesBlocks } from "./MethodBlocks";

export function SourcesPanel() {
  const stats = provenanceStats();
  const sources = Object.entries(RAW_MODEL.sources).filter(([id]) => id !== "expert-estimate");
  return (
    <Panel variant="solid" className="p-6 md:p-8">
      <Collapsible title="Where the numbers come from" subtitle={`${stats.total} values: ${stats.published} published, ${stats.estimated} estimates`}>
        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {sources.map(([id, s]) => (
            <li key={id} className="text-base leading-6 text-ink">
              <span className="font-semibold">{s.publisher}</span> <span>— {s.label}</span>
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
      </Collapsible>
    </Panel>
  );
}

export function MethodsView() {
  const [selectedMethod, setSelectedMethod] = useState<"naive" | "bayes">("naive");

  return (
    <div className="space-y-5">
      <Panel variant="solid" className="p-7 md:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent-ink">Methods</p>
        <h1 className="mt-1 max-w-[20ch] text-[clamp(2.2rem,4.6vw,3.6rem)] font-semibold">Two ways to update a belief</h1>

        <div className="mt-6 grid grid-cols-1 gap-2 rounded-[16px] border border-line-strong bg-mist p-2 sm:grid-cols-2" role="tablist" aria-label="Inference method">
          <button
            type="button"
            role="tab"
            id="naive-bayes-tab"
            aria-selected={selectedMethod === "naive"}
            aria-controls="method-panel"
            onClick={() => setSelectedMethod("naive")}
            className={`rounded-[12px] px-4 py-3 text-base font-bold transition-colors ${
              selectedMethod === "naive" ? "bg-white text-accent-ink shadow-card" : "text-ink/80 hover:text-ink"
            }`}
          >
            <span className="num mr-2 text-sm">01</span>
            Naive Bayes
          </button>
          <button
            type="button"
            role="tab"
            id="bayesian-network-tab"
            aria-selected={selectedMethod === "bayes"}
            aria-controls="method-panel"
            onClick={() => setSelectedMethod("bayes")}
            className={`rounded-[12px] px-4 py-3 text-base font-bold transition-colors ${
              selectedMethod === "bayes" ? "bg-white text-accent-ink shadow-card" : "text-ink/80 hover:text-ink"
            }`}
          >
            <span className="num mr-2 text-sm">02</span>
            Bayesian network
          </button>
        </div>
      </Panel>

      <AnimatePresence mode="wait" initial={false}>
        {selectedMethod === "naive" ? (
          <motion.div
            key="naive"
            id="method-panel"
            role="tabpanel"
            aria-labelledby="naive-bayes-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <Panel variant="solid" className="p-7 md:p-10">
              <NaiveBayesBlocks />
            </Panel>
          </motion.div>
        ) : (
          <motion.div
            key="bayes"
            id="method-panel"
            role="tabpanel"
            aria-labelledby="bayesian-network-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <Panel variant="solid" className="p-7 md:p-10">
              <BayesNetBlocks />
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>

      <SourcesPanel />
    </div>
  );
}
