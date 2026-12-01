import { DISEASE_IDS } from "../ids";
import type { Model } from "../model";
import { fromIds } from "../utils";
import { logLikelihoods, observedSymptoms, riskLogAdjust, softmax } from "./core";
import type { Evidence, MethodCore } from "./types";

/**
 * Naive Bayes: diseases are mutually exclusive and exhaustive, symptoms are independent given the disease.
 *   ln score(D) = ln P(D) + sum(ln m_risk) + sum_i ln P(e_i | D)      (computed in log-space)
 *   P(D | e)    = exp(ln score(D) - logsumexp(ln score))
 * Risk factors adjust the prior; unknown risk factors and unknown symptoms are skipped.
 */
export function runNaiveBayes(model: Model, evidence: Evidence): MethodCore {
  const observed = observedSymptoms(evidence.symptoms);
  const logPrior = fromIds(DISEASE_IDS, (d) => Math.log(model.prior[d]) + riskLogAdjust(model, d, evidence.profile));
  const adjustedPrior = softmax(logPrior);
  const logLik = logLikelihoods(model, observed);
  const logScore = fromIds(DISEASE_IDS, (d) => Math.log(adjustedPrior[d]) + logLik[d]);
  return { observed, adjustedPrior, posterior: softmax(logScore) };
}
