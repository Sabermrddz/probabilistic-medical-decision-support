import rawJson from "@/data/model.json";
import { fromIds } from "./utils";
import { RawModelSchema, type RawModel } from "./modelSchema";
import { DISEASE_IDS, RISK_FACTOR_IDS, RISK_STATES, SYMPTOM_IDS, type DiseaseId, type RiskFactorId, type SymptomId } from "./ids";

export interface Interaction {
  disease: DiseaseId;
  when: Partial<Record<RiskFactorId, string>>;
  multiplier: number;
}

/** Plain numbers used by the inference engine (provenance stripped). */
export interface Model {
  prior: Record<DiseaseId, number>;
  likelihood: Record<DiseaseId, Record<SymptomId, number>>;
  /** P(risk factor = state) in the general population, used to sum out unknown risk factors. */
  population: Record<RiskFactorId, Record<string, number>>;
  /** Naive Bayes risk multipliers on the prior, and the single-factor part of the Bayesian-network CPT. */
  multiplier: Record<DiseaseId, Record<RiskFactorId, Record<string, number>>>;
  /** Joint-CPT terms used only by the Bayesian network. */
  interactions: Interaction[];
}

export function parseModel(json: unknown): RawModel {
  return RawModelSchema.parse(json);
}

export function resolveModel(raw: RawModel): Model {
  return {
    prior: fromIds(DISEASE_IDS, (d) => raw.priors[d].value),
    likelihood: fromIds(DISEASE_IDS, (d) => fromIds(SYMPTOM_IDS, (s) => raw.likelihoods[d][s].value)),
    population: fromIds(RISK_FACTOR_IDS, (f) =>
      Object.fromEntries(RISK_STATES[f].map((s) => [s, raw.riskFactors[f].population[s].value])),
    ),
    multiplier: fromIds(DISEASE_IDS, (d) =>
      fromIds(RISK_FACTOR_IDS, (f) => Object.fromEntries(RISK_STATES[f].map((s) => [s, raw.riskMultipliers[d][f][s].value]))),
    ),
    interactions: raw.cptInteractions.map((i) => ({ disease: i.disease, when: i.when, multiplier: i.multiplier.value })),
  };
}

/** Validated source data (with provenance) — used by the Model explorer. */
export const RAW_MODEL: RawModel = parseModel(rawJson);
/** Numbers used by the engine. */
export const MODEL: Model = resolveModel(RAW_MODEL);

export interface ProvenanceStats {
  total: number;
  published: number;
  estimated: number;
}

/** Count published vs estimated values across the whole model. */
export function provenanceStats(raw: RawModel = RAW_MODEL): ProvenanceStats {
  let published = 0;
  let estimated = 0;
  const count = (isAssumed: boolean) => (isAssumed ? estimated++ : published++);
  for (const d of DISEASE_IDS) {
    count(raw.priors[d].isAssumed);
    for (const s of SYMPTOM_IDS) count(raw.likelihoods[d][s].isAssumed);
    for (const f of RISK_FACTOR_IDS) for (const s of RISK_STATES[f]) count(raw.riskMultipliers[d][f][s].isAssumed);
  }
  for (const f of RISK_FACTOR_IDS) for (const s of RISK_STATES[f]) count(raw.riskFactors[f].population[s].isAssumed);
  for (const i of raw.cptInteractions) count(i.multiplier.isAssumed);
  return { total: published + estimated, published, estimated };
}

/** Return a copy of the model with edited priors and/or one edited likelihood (Sensitivity page). */
export function withOverrides(
  model: Model,
  overrides: { prior?: Record<DiseaseId, number>; likelihood?: { disease: DiseaseId; symptom: SymptomId; value: number } },
): Model {
  const likelihood = { ...model.likelihood };
  if (overrides.likelihood) {
    const { disease, symptom, value } = overrides.likelihood;
    likelihood[disease] = { ...likelihood[disease], [symptom]: value };
  }
  return { ...model, prior: overrides.prior ?? model.prior, likelihood };
}
