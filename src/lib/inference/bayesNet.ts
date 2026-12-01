import { DISEASE_IDS, RISK_FACTOR_IDS, RISK_STATES, type DiseaseId, type Profile, type RiskFactorId } from "../ids";
import type { Model } from "../model";
import { fromIds } from "../utils";
import { logLikelihoods, observedSymptoms } from "./core";
import type { DiseaseMap, EnumerationRow, Evidence, FactorStep, InteractionStep, MethodCore, PriorRow } from "./types";

/**
 * Bayesian network:  Risk factors (6 parents) -> Disease -> Symptoms (21 children).
 *   P(R1..R6, D, S1..S21) = prod P(Rk) * P(D | R1..R6) * prod P(Si | D)
 * Query by enumeration: sum the joint over every unobserved risk-factor assignment, then normalize.
 * Hidden symptom leaves sum out to exactly 1 and contribute no factor.
 */

export interface RiskAssignment {
  assignment: Record<RiskFactorId, string>;
  weight: number;
}

/** All risk-factor assignments consistent with the profile; unknown factors are enumerated with population weights. */
export function enumerateAssignments(model: Model, profile: Profile): RiskAssignment[] {
  let acc: RiskAssignment[] = [{ assignment: {} as Record<RiskFactorId, string>, weight: 1 }];
  for (const f of RISK_FACTOR_IDS) {
    const known = profile[f];
    const states: readonly string[] = known ? [known] : RISK_STATES[f];
    acc = acc.flatMap((a) =>
      states.map((s) => ({
        assignment: { ...a.assignment, [f]: s },
        weight: a.weight * (known ? 1 : model.population[f][s]),
      })),
    );
  }
  return acc;
}

function matches(when: Partial<Record<RiskFactorId, string>>, assignment: Record<RiskFactorId, string>): boolean {
  return (Object.entries(when) as Array<[RiskFactorId, string]>).every(([f, s]) => assignment[f] === s);
}

/** Unnormalized CPT entry for one disease and one parent assignment, with every multiplication recorded. */
export function cptDerivation(model: Model, disease: DiseaseId, assignment: Record<RiskFactorId, string>) {
  const base = model.prior[disease];
  let running = base;
  const factors: FactorStep[] = RISK_FACTOR_IDS.map((factor) => {
    const state = assignment[factor];
    const multiplier = model.multiplier[disease][factor][state];
    const before = running;
    running = before * multiplier;
    return { factor, state, multiplier, before, after: running };
  });
  const interactions: InteractionStep[] = [];
  for (const it of model.interactions) {
    if (it.disease !== disease || !matches(it.when, assignment)) continue;
    const before = running;
    running = before * it.multiplier;
    interactions.push({ when: it.when, multiplier: it.multiplier, before, after: running });
  }
  return { base, factors, interactions, unnormalized: running };
}

/** P(D | parents) for every disease: the Disease node's CPT row for this assignment. */
export function cptRows(model: Model, assignment: Record<RiskFactorId, string>): { rows: PriorRow[]; normalizer: number } {
  const parts = DISEASE_IDS.map((disease) => ({ disease, ...cptDerivation(model, disease, assignment) }));
  const normalizer = parts.reduce((acc, p) => acc + p.unnormalized, 0);
  return { rows: parts.map((p) => ({ ...p, normalized: p.unnormalized / normalizer })), normalizer };
}

/** Lean version of `cptRows` (numbers only) used inside the enumeration loop. */
export function cptRow(model: Model, assignment: Record<RiskFactorId, string>): DiseaseMap<number> {
  const unnormalized = fromIds(DISEASE_IDS, (disease) => {
    let x = model.prior[disease];
    for (const f of RISK_FACTOR_IDS) x *= model.multiplier[disease][f][assignment[f]];
    for (const it of model.interactions) if (it.disease === disease && matches(it.when, assignment)) x *= it.multiplier;
    return x;
  });
  const z = DISEASE_IDS.reduce((acc, d) => acc + unnormalized[d], 0);
  return fromIds(DISEASE_IDS, (d) => unnormalized[d] / z);
}

export interface BayesNetCore extends MethodCore {
  enumeration: EnumerationRow[];
}

export function runBayesNet(model: Model, evidence: Evidence, keepRows = false): BayesNetCore {
  const observed = observedSymptoms(evidence.symptoms);
  const logLik = logLikelihoods(model, observed);
  const likelihood = fromIds(DISEASE_IDS, (d) => Math.exp(logLik[d]));
  const assignments = enumerateAssignments(model, evidence.profile);

  const joint = fromIds(DISEASE_IDS, () => 0);
  const marginal = fromIds(DISEASE_IDS, () => 0);
  const enumeration: EnumerationRow[] = [];

  assignments.forEach((a, index) => {
    const cpt = cptRow(model, a.assignment);
    for (const d of DISEASE_IDS) {
      const j = a.weight * cpt[d] * likelihood[d];
      joint[d] += j;
      marginal[d] += a.weight * cpt[d];
      if (keepRows) enumeration.push({ index, assignment: a.assignment, weight: a.weight, disease: d, cpt: cpt[d], likelihood: likelihood[d], joint: j });
    }
  });

  const total = DISEASE_IDS.reduce((acc, d) => acc + joint[d], 0);
  const marginalTotal = DISEASE_IDS.reduce((acc, d) => acc + marginal[d], 0);
  return {
    observed,
    adjustedPrior: fromIds(DISEASE_IDS, (d) => marginal[d] / marginalTotal),
    posterior: fromIds(DISEASE_IDS, (d) => joint[d] / total),
    enumeration,
  };
}
