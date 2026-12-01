import { DISEASE_IDS, RISK_FACTOR_IDS, SYMPTOM_IDS, type DiseaseId, type Profile, type SymptomEvidence, type SymptomId } from "../ids";
import type { Model } from "../model";
import { fromIds } from "../utils";
import type { Contribution, DiseaseMap, ObservedSymptom, Ranked } from "./types";

export function observedSymptoms(evidence: SymptomEvidence): ObservedSymptom[] {
  const out: ObservedSymptom[] = [];
  for (const symptom of SYMPTOM_IDS) {
    const state = evidence[symptom];
    if (state === "present" || state === "absent") out.push({ symptom, state });
  }
  return out;
}

/** P(symptom | disease) if present, 1 - P(symptom | disease) if absent. */
export function usedLikelihood(model: Model, disease: DiseaseId, symptom: SymptomId, state: "present" | "absent"): number {
  const p = model.likelihood[disease][symptom];
  return state === "present" ? p : 1 - p;
}

/** Sum of log-likelihoods over observed symptoms. Unknown symptoms are skipped (they sum out to 1). */
export function logLikelihoods(model: Model, observed: ObservedSymptom[]): DiseaseMap<number> {
  return fromIds(DISEASE_IDS, (d) => observed.reduce((acc, o) => acc + Math.log(usedLikelihood(model, d, o.symptom, o.state)), 0));
}

/** Normalize log-scores into probabilities (log-sum-exp for stability). */
export function softmax(logs: DiseaseMap<number>): DiseaseMap<number> {
  const max = Math.max(...DISEASE_IDS.map((d) => logs[d]));
  const exps = fromIds(DISEASE_IDS, (d) => Math.exp(logs[d] - max));
  const sum = DISEASE_IDS.reduce((acc, d) => acc + exps[d], 0);
  return fromIds(DISEASE_IDS, (d) => exps[d] / sum);
}

export function logSumExp(values: number[]): number {
  const max = Math.max(...values);
  return max + Math.log(values.reduce((acc, v) => acc + Math.exp(v - max), 0));
}

/** Sum of ln(multiplier) over the known risk factors. */
export function riskLogAdjust(model: Model, disease: DiseaseId, profile: Profile): number {
  let total = 0;
  for (const f of RISK_FACTOR_IDS) {
    const state = profile[f];
    if (state) total += Math.log(model.multiplier[disease][f][state]);
  }
  return total;
}

export function rank(p: DiseaseMap<number>): Ranked[] {
  return DISEASE_IDS.map((id) => ({ id, p: p[id] })).sort((a, b) => b.p - a.p);
}

/**
 * Weight of evidence per observed symptom, per disease:
 * ln [ P(obs | D) / P(obs | not D) ], where "not D" mixes the other diseases by their effective prior.
 */
export function computeContributions(model: Model, observed: ObservedSymptom[], effectivePrior: DiseaseMap<number>): DiseaseMap<Contribution[]> {
  return fromIds(DISEASE_IDS, (d) =>
    observed.map((o) => {
      const withDisease = usedLikelihood(model, d, o.symptom, o.state);
      let weighted = 0;
      let weight = 0;
      for (const other of DISEASE_IDS) {
        if (other === d) continue;
        weighted += effectivePrior[other] * usedLikelihood(model, other, o.symptom, o.state);
        weight += effectivePrior[other];
      }
      const withoutDisease = weight > 0 ? weighted / weight : withDisease;
      const logOdds = Math.log(withDisease / withoutDisease);
      return { symptom: o.symptom, state: o.state, withDisease, withoutDisease, logOdds, ratio: Math.exp(logOdds) };
    }),
  );
}
