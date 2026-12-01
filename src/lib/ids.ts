/** Canonical identifiers shared by the model, glossary, UI and tests. */

export const DISEASE_IDS = [
  "influenza",
  "common-cold",
  "covid-19",
  "allergic-rhinitis",
  "strep-throat",
  "bronchitis",
  "pneumonia",
  "gastroenteritis",
  "migraine",
  "type-2-diabetes",
  "other",
] as const;
export type DiseaseId = (typeof DISEASE_IDS)[number];

/** The ten real conditions (everything except "other"). */
export const CONDITION_IDS = DISEASE_IDS.filter((d): d is Exclude<DiseaseId, "other"> => d !== "other");

export const BODY_SYSTEM_IDS = ["general", "nose-throat", "lungs-chest", "head-eyes", "digestive", "metabolic"] as const;
export type BodySystemId = (typeof BODY_SYSTEM_IDS)[number];

export const SYMPTOM_IDS = [
  "fever",
  "fatigue",
  "muscle-aches",
  "sore-throat",
  "runny-nose",
  "sneezing",
  "loss-of-smell",
  "cough",
  "dry-cough",
  "shortness-of-breath",
  "chest-pain",
  "headache",
  "itchy-eyes",
  "blurred-vision",
  "light-sensitivity",
  "nausea",
  "vomiting",
  "diarrhea",
  "abdominal-pain",
  "excessive-thirst",
  "frequent-urination",
] as const;
export type SymptomId = (typeof SYMPTOM_IDS)[number];

export const SYMPTOM_SYSTEM: Record<SymptomId, BodySystemId> = {
  fever: "general",
  fatigue: "general",
  "muscle-aches": "general",
  "sore-throat": "nose-throat",
  "runny-nose": "nose-throat",
  sneezing: "nose-throat",
  "loss-of-smell": "nose-throat",
  cough: "lungs-chest",
  "dry-cough": "lungs-chest",
  "shortness-of-breath": "lungs-chest",
  "chest-pain": "lungs-chest",
  headache: "head-eyes",
  "itchy-eyes": "head-eyes",
  "blurred-vision": "head-eyes",
  "light-sensitivity": "head-eyes",
  nausea: "digestive",
  vomiting: "digestive",
  diarrhea: "digestive",
  "abdominal-pain": "digestive",
  "excessive-thirst": "metabolic",
  "frequent-urination": "metabolic",
};

export const RISK_FACTOR_IDS = ["age", "smoker", "vaccinated", "season", "bmi", "family"] as const;
export type RiskFactorId = (typeof RISK_FACTOR_IDS)[number];

export const RISK_STATES = {
  age: ["child", "adult", "older"],
  smoker: ["yes", "no"],
  vaccinated: ["yes", "no"],
  season: ["winter", "spring", "summer", "autumn"],
  bmi: ["healthy", "overweight", "obese"],
  family: ["yes", "no"],
} as const satisfies Record<RiskFactorId, readonly string[]>;

export type RiskStateOf<F extends RiskFactorId> = (typeof RISK_STATES)[F][number];

/** A patient profile. `null` means "not sure": the factor is skipped (Naive Bayes) or summed out (Bayesian network). */
export type Profile = { [F in RiskFactorId]: RiskStateOf<F> | null };

export type SymptomState = "present" | "absent" | "unknown";
export type SymptomEvidence = Record<SymptomId, SymptomState>;

export type Method = "naive-bayes" | "bayesian-network";
export const METHOD_LABEL: Record<Method, string> = {
  "naive-bayes": "Naive Bayes",
  "bayesian-network": "Bayesian network",
};

export function emptyEvidence(): SymptomEvidence {
  return Object.fromEntries(SYMPTOM_IDS.map((s) => [s, "unknown"])) as SymptomEvidence;
}

export function emptyProfile(): Profile {
  return { age: null, smoker: null, vaccinated: null, season: null, bmi: null, family: null };
}

export function isDiseaseId(v: string): v is DiseaseId {
  return (DISEASE_IDS as readonly string[]).includes(v);
}
export function isSymptomId(v: string): v is SymptomId {
  return (SYMPTOM_IDS as readonly string[]).includes(v);
}
