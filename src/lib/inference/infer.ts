import type { Method } from "../ids";
import type { Model } from "../model";
import { runBayesNet } from "./bayesNet";
import { computeContributions, rank } from "./core";
import { runNaiveBayes } from "./naiveBayes";
import { buildTrace } from "./trace";
import type { Evidence, InferenceResult, Trace } from "./types";

/**
 * Run one query. Returns prior, posterior, top 5, per-symptom contributions and a lazily built full trace.
 */
export function infer(model: Model, evidence: Evidence, method: Method): InferenceResult {
  const core = method === "naive-bayes" ? runNaiveBayes(model, evidence) : runBayesNet(model, evidence);
  const ranking = rank(core.posterior);
  let cached: Trace | undefined;
  return {
    method,
    prior: model.prior,
    adjustedPrior: core.adjustedPrior,
    posterior: core.posterior,
    ranking,
    top5: ranking.slice(0, 5),
    contributions: computeContributions(model, core.observed, core.adjustedPrior),
    observed: core.observed,
    get trace(): Trace {
      cached ??= buildTrace(model, evidence, method);
      return cached;
    },
  };
}
