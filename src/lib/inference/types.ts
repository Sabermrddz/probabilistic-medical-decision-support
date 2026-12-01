import type { DiseaseId, Method, Profile, RiskFactorId, SymptomEvidence, SymptomId, SymptomState } from "../ids";

export type DiseaseMap<T> = Record<DiseaseId, T>;

export interface Evidence {
  symptoms: SymptomEvidence;
  profile: Profile;
}

export interface ObservedSymptom {
  symptom: SymptomId;
  state: "present" | "absent";
}

export interface Ranked {
  id: DiseaseId;
  p: number;
}

/** Weight of evidence of one observed symptom for one disease (versus "any other disease"). */
export interface Contribution {
  symptom: SymptomId;
  state: "present" | "absent";
  /** P(observation | disease) */
  withDisease: number;
  /** P(observation | not this disease), weighted by the other diseases' priors */
  withoutDisease: number;
  /** ln(withDisease / withoutDisease): >0 pushes the disease up, <0 pushes it down */
  logOdds: number;
  /** exp(logOdds): how many times more (or less) likely the observation is with the disease */
  ratio: number;
}

// ---- Trace ----------------------------------------------------------------------------------------------

export interface FactorStep {
  factor: RiskFactorId;
  state: string | null;
  multiplier: number | null;
  before: number;
  after: number;
}

export interface InteractionStep {
  when: Partial<Record<RiskFactorId, string>>;
  multiplier: number;
  before: number;
  after: number;
}

/** One disease's prior after risk factors (Naive Bayes) or one CPT entry P(D | parents) (Bayesian network). */
export interface PriorRow {
  disease: DiseaseId;
  base: number;
  factors: FactorStep[];
  interactions: InteractionStep[];
  unnormalized: number;
  normalized: number;
}

export interface CptAssignment {
  index: number;
  assignment: Record<RiskFactorId, string>;
  /** P(risk-factor assignment): 1 when every factor is known, else the product of population probabilities */
  weight: number;
  rows: PriorRow[];
  normalizer: number;
}

export interface LikelihoodCell {
  /** P(symptom | disease) */
  p: number;
  /** Value used in the product: p if present, 1 - p if absent, null if skipped (unknown) */
  used: number | null;
}

export interface LikelihoodRow {
  symptom: SymptomId;
  state: SymptomState;
  cells: DiseaseMap<LikelihoodCell>;
}

export interface ChainStep {
  symptom: SymptomId;
  state: "present" | "absent";
  factor: number;
  before: number;
  after: number;
  logFactor: number;
  logAfter: number;
}

export interface ProductRow {
  disease: DiseaseId;
  start: number;
  steps: ChainStep[];
  score: number;
  logScore: number;
}

export interface EnumerationRow {
  index: number;
  assignment: Record<RiskFactorId, string>;
  weight: number;
  disease: DiseaseId;
  /** P(D | parents) */
  cpt: number;
  /** Product of symptom likelihoods for D */
  likelihood: number;
  joint: number;
}

export interface ScoreTotals {
  scores: DiseaseMap<number>;
  total: number;
  logTotal: number;
}

export interface PosteriorRow {
  disease: DiseaseId;
  score: number;
  total: number;
  posterior: number;
}

interface TraceBase {
  observed: ObservedSymptom[];
  skipped: SymptomId[];
  profile: Array<{ factor: RiskFactorId; state: string | null }>;
  step2: LikelihoodRow[];
  step3: ProductRow[];
  step4: ScoreTotals;
  step5: PosteriorRow[];
}

export interface NaiveBayesTrace extends TraceBase {
  method: "naive-bayes";
  step1: { rows: PriorRow[]; normalizer: number };
}

export interface BayesNetTrace extends TraceBase {
  method: "bayesian-network";
  step1: { assignments: CptAssignment[] };
  enumeration: EnumerationRow[];
}

export type Trace = NaiveBayesTrace | BayesNetTrace;

export interface InferenceResult {
  method: Method;
  /** Model prior P(D) before any risk factor */
  prior: DiseaseMap<number>;
  /** Prior after risk factors (Naive Bayes) or marginal of the CPT (Bayesian network) */
  adjustedPrior: DiseaseMap<number>;
  posterior: DiseaseMap<number>;
  ranking: Ranked[];
  top5: Ranked[];
  contributions: DiseaseMap<Contribution[]>;
  observed: ObservedSymptom[];
  /** Full operation trace, built on first access. */
  readonly trace: Trace;
}

/** Numbers every method must produce before ranking and explanation are layered on. */
export interface MethodCore {
  observed: ObservedSymptom[];
  adjustedPrior: DiseaseMap<number>;
  posterior: DiseaseMap<number>;
}
