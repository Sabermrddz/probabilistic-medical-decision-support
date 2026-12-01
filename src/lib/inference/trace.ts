import { DISEASE_IDS, RISK_FACTOR_IDS, SYMPTOM_IDS, type Method } from "../ids";
import type { Model } from "../model";
import { fromIds } from "../utils";
import { cptRows, enumerateAssignments, runBayesNet } from "./bayesNet";
import { observedSymptoms, usedLikelihood } from "./core";
import type {
  CptAssignment,
  Evidence,
  FactorStep,
  LikelihoodRow,
  PosteriorRow,
  PriorRow,
  ProductRow,
  ScoreTotals,
  Trace,
} from "./types";

function likelihoodRows(model: Model, evidence: Evidence): LikelihoodRow[] {
  return SYMPTOM_IDS.map((symptom) => {
    const state = evidence.symptoms[symptom];
    return {
      symptom,
      state,
      cells: fromIds(DISEASE_IDS, (d) => ({
        p: model.likelihood[d][symptom],
        used: state === "unknown" ? null : usedLikelihood(model, d, symptom, state),
      })),
    };
  });
}

/** Running product per disease: start * f1 * f2 * ... with the log-space sum alongside. */
function productRows(model: Model, evidence: Evidence, start: Record<(typeof DISEASE_IDS)[number], number>): ProductRow[] {
  const observed = observedSymptoms(evidence.symptoms);
  return DISEASE_IDS.map((disease) => {
    let running = start[disease];
    let logRunning = Math.log(running);
    const steps = observed.map((o) => {
      const factor = usedLikelihood(model, disease, o.symptom, o.state);
      const before = running;
      running = before * factor;
      const logFactor = Math.log(factor);
      logRunning += logFactor;
      return { symptom: o.symptom, state: o.state, factor, before, after: running, logFactor, logAfter: logRunning };
    });
    return { disease, start: start[disease], steps, score: running, logScore: logRunning };
  });
}

function totalsOf(scores: ScoreTotals["scores"]): ScoreTotals {
  const total = DISEASE_IDS.reduce((acc, d) => acc + scores[d], 0);
  return { scores, total, logTotal: Math.log(total) };
}

function posteriorRows(t: ScoreTotals): PosteriorRow[] {
  return DISEASE_IDS.map((disease) => ({ disease, score: t.scores[disease], total: t.total, posterior: t.scores[disease] / t.total }));
}

function naiveBayesPriorRows(model: Model, evidence: Evidence): { rows: PriorRow[]; normalizer: number } {
  const parts = DISEASE_IDS.map((disease) => {
    const base = model.prior[disease];
    let running = base;
    const factors: FactorStep[] = RISK_FACTOR_IDS.map((factor) => {
      const state = evidence.profile[factor];
      const multiplier = state ? model.multiplier[disease][factor][state] : null;
      const before = running;
      if (multiplier !== null) running = before * multiplier;
      return { factor, state, multiplier, before, after: running };
    });
    return { disease, base, factors, interactions: [], unnormalized: running };
  });
  const normalizer = parts.reduce((acc, p) => acc + p.unnormalized, 0);
  return { rows: parts.map((p) => ({ ...p, normalized: p.unnormalized / normalizer })), normalizer };
}

/** Every operation that leads to the posterior, in order, using the patient's real numbers. */
export function buildTrace(model: Model, evidence: Evidence, method: Method): Trace {
  const observed = observedSymptoms(evidence.symptoms);
  const skipped = SYMPTOM_IDS.filter((s) => evidence.symptoms[s] === "unknown");
  const profile = RISK_FACTOR_IDS.map((factor) => ({ factor, state: evidence.profile[factor] }));
  const step2 = likelihoodRows(model, evidence);

  if (method === "naive-bayes") {
    const step1 = naiveBayesPriorRows(model, evidence);
    const start = fromIds(DISEASE_IDS, (d) => step1.rows.find((r) => r.disease === d)?.normalized ?? 0);
    const step3 = productRows(model, evidence, start);
    const step4 = totalsOf(fromIds(DISEASE_IDS, (d) => step3.find((r) => r.disease === d)?.score ?? 0));
    return { method, observed, skipped, profile, step1, step2, step3, step4, step5: posteriorRows(step4) };
  }

  const assignments: CptAssignment[] = enumerateAssignments(model, evidence.profile).map((a, index) => ({
    index,
    assignment: a.assignment,
    weight: a.weight,
    ...cptRows(model, a.assignment),
  }));
  const core = runBayesNet(model, evidence, true);
  const step3 = productRows(model, evidence, fromIds(DISEASE_IDS, () => 1));
  const step4 = totalsOf(
    fromIds(DISEASE_IDS, (d) => core.enumeration.filter((r) => r.disease === d).reduce((acc, r) => acc + r.joint, 0)),
  );
  return { method, observed, skipped, profile, step1: { assignments }, step2, step3, step4, step5: posteriorRows(step4), enumeration: core.enumeration };
}
