import { DISEASE_IDS, SYMPTOM_IDS, emptyEvidence, type DiseaseId, type Method, type SymptomEvidence, type SymptomId } from "../ids";
import { GLOSSARY, diseaseName, symptomName } from "../glossary";
import type { Model } from "../model";
import { fromIds } from "../utils";
import { infer } from "./infer";
import type { Contribution, DiseaseMap, Evidence, InferenceResult } from "./types";

// ---- Method comparison ------------------------------------------------------------------------------------

export interface ComparisonRow {
  id: DiseaseId;
  nb: number;
  bn: number;
  /** bn - nb, in probability points */
  diff: number;
}

export function compareMethods(model: Model, evidence: Evidence) {
  const nb = infer(model, evidence, "naive-bayes");
  const bn = infer(model, evidence, "bayesian-network");
  const rows: ComparisonRow[] = DISEASE_IDS.map((id) => ({ id, nb: nb.posterior[id], bn: bn.posterior[id], diff: bn.posterior[id] - nb.posterior[id] })).sort(
    (a, b) => Math.max(b.nb, b.bn) - Math.max(a.nb, a.bn),
  );
  return { nb, bn, rows };
}

// ---- Best next question -----------------------------------------------------------------------------------

export interface NextQuestion {
  symptom: SymptomId;
  /** The disease the symptom is more typical of */
  first: DiseaseId;
  second: DiseaseId;
  pFirst: number;
  pSecond: number;
}

/** The unanswered symptom whose probability differs most between the two leading diseases. */
export function nextQuestion(model: Model, result: InferenceResult, evidence: SymptomEvidence): NextQuestion | null {
  const [a, b] = result.ranking;
  if (!a || !b) return null;
  let best: NextQuestion | null = null;
  let bestGap = -1;
  for (const symptom of SYMPTOM_IDS) {
    if (evidence[symptom] !== "unknown") continue;
    const pa = model.likelihood[a.id][symptom];
    const pb = model.likelihood[b.id][symptom];
    const gap = Math.abs(pa - pb);
    if (gap > bestGap) {
      bestGap = gap;
      best = pa >= pb ? { symptom, first: a.id, second: b.id, pFirst: pa, pSecond: pb } : { symptom, first: b.id, second: a.id, pFirst: pb, pSecond: pa };
    }
  }
  return best;
}

export function nextQuestionSentence(q: NextQuestion): string {
  const pct = (p: number) => `${Math.round(p * 100)}%`;
  return `Ask about ${symptomName(q.symptom).toLowerCase()}: it appears in ${pct(q.pFirst)} of ${diseaseName(q.first)} cases but only ${pct(q.pSecond)} of ${diseaseName(q.second)} cases.`;
}

// ---- History: how the posterior moves as each symptom is added -------------------------------------------

export interface HistoryPoint {
  step: number;
  label: string;
  symptom: SymptomId | null;
  posterior: DiseaseMap<number>;
}

export function historyByOrder(model: Model, evidence: Evidence, method: Method, order: SymptomId[]): HistoryPoint[] {
  const active = order.filter((s) => evidence.symptoms[s] !== "unknown");
  const running = emptyEvidence();
  const points: HistoryPoint[] = [{ step: 0, label: "Start", symptom: null, posterior: infer(model, { symptoms: { ...running }, profile: evidence.profile }, method).posterior }];
  active.forEach((symptom, i) => {
    running[symptom] = evidence.symptoms[symptom];
    const posterior = infer(model, { symptoms: { ...running }, profile: evidence.profile }, method).posterior;
    const prefix = evidence.symptoms[symptom] === "absent" ? "No " : "+ ";
    points.push({ step: i + 1, label: `${prefix}${symptomName(symptom)}`, symptom, posterior });
  });
  return points;
}

// ---- Plain-words contribution -----------------------------------------------------------------------------

export interface ContributionWords {
  direction: "up" | "down" | "flat";
  /** e.g. "4.1× more likely" */
  effect: string;
  ratio: number;
}

export function describeContribution(c: Contribution): ContributionWords {
  const r = c.ratio;
  const fmt = (x: number) => (x >= 10 ? x.toFixed(0) : x.toFixed(1));
  if (r >= 1.15) return { direction: "up", effect: `${fmt(r)}× more likely`, ratio: r };
  if (r <= 1 / 1.15) return { direction: "down", effect: `${fmt(1 / r)}× less likely`, ratio: r };
  return { direction: "flat", effect: "about as likely", ratio: r };
}

export function contributionSentence(c: Contribution, disease: DiseaseId): string {
  const w = describeContribution(c);
  const state = c.state === "present" ? "present" : "absent";
  if (w.direction === "flat") return `${symptomName(c.symptom)} (${state}) barely changes ${diseaseName(disease)}.`;
  return `${symptomName(c.symptom)} (${state}) makes ${diseaseName(disease)} ${w.effect}.`;
}

// ---- Decision support -------------------------------------------------------------------------------------

export const CONFIRM_THRESHOLD = 0.7;

export interface RedFlagRule {
  id: string;
  title: string;
  detail: string;
  allOf: SymptomId[];
  anyOf?: SymptomId[];
}

export const RED_FLAG_RULES: RedFlagRule[] = [
  {
    id: "breath-chest",
    title: "Breathing trouble with chest pain",
    detail: "This pairing needs a same-day in-person assessment to check the heart and lungs.",
    allOf: ["shortness-of-breath", "chest-pain"],
  },
  {
    id: "fever-head-light",
    title: "Fever, headache and light sensitivity together",
    detail: "This trio needs a same-day in-person assessment to rule out infection around the brain.",
    allOf: ["fever", "headache", "light-sensitivity"],
  },
  {
    id: "sugar-crisis",
    title: "Thirst, frequent urination and blurred vision with stomach upset",
    detail: "This pattern can mean dangerously high blood sugar and needs a same-day blood glucose check.",
    allOf: ["excessive-thirst", "frequent-urination", "blurred-vision"],
    anyOf: ["nausea", "vomiting", "abdominal-pain"],
  },
  {
    id: "dehydration",
    title: "Vomiting, diarrhea and extreme thirst",
    detail: "Fluid is being lost faster than it is replaced, so a hydration check should happen today.",
    allOf: ["vomiting", "diarrhea", "excessive-thirst"],
  },
  {
    id: "fever-breath-cough",
    title: "Fever with cough and shortness of breath",
    detail: "This combination can signal a chest infection that needs an exam and oxygen reading today.",
    allOf: ["fever", "cough", "shortness-of-breath"],
  },
];

export interface Decision {
  top: { id: DiseaseId; p: number };
  confirmation: { disease: DiseaseId; test: string } | null;
  redFlags: RedFlagRule[];
}

export function decide(result: InferenceResult, evidence: SymptomEvidence): Decision {
  const top = result.ranking[0];
  const test = GLOSSARY.diseases[top.id].confirmationTest;
  const present = (s: SymptomId) => evidence[s] === "present";
  const redFlags = RED_FLAG_RULES.filter((r) => r.allOf.every(present) && (!r.anyOf || r.anyOf.some(present)));
  return {
    top,
    confirmation: top.p > CONFIRM_THRESHOLD && test ? { disease: top.id, test } : null,
    redFlags,
  };
}

/** For hint cards: the diseases a symptom is most typical of, and a disease's most typical symptoms. */
export function symptomPointsTo(model: Model, symptom: SymptomId, count = 3): Array<{ id: DiseaseId; p: number }> {
  return DISEASE_IDS.filter((d) => d !== "other")
    .map((id) => ({ id, p: model.likelihood[id][symptom] }))
    .sort((a, b) => b.p - a.p)
    .slice(0, count);
}

export function diseaseTopSymptoms(model: Model, disease: DiseaseId, count = 5): Array<{ id: SymptomId; p: number }> {
  return SYMPTOM_IDS.map((id) => ({ id, p: model.likelihood[disease][id] }))
    .sort((a, b) => b.p - a.p)
    .slice(0, count);
}

export function emptyPosteriorMap(): DiseaseMap<number> {
  return fromIds(DISEASE_IDS, () => 0);
}
