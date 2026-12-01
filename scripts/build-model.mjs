// Generates src/data/model.json from compact tables.
// Every value is written as { value, source, isAssumed }.
// Run: node scripts/build-model.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const DISEASES = [
  "influenza", "common-cold", "covid-19", "allergic-rhinitis", "strep-throat",
  "bronchitis", "pneumonia", "gastroenteritis", "migraine", "type-2-diabetes", "other",
];

const SYMPTOMS = [
  "fever", "fatigue", "muscle-aches", "sore-throat", "runny-nose", "sneezing", "loss-of-smell",
  "cough", "dry-cough", "shortness-of-breath", "chest-pain",
  "headache", "itchy-eyes", "blurred-vision", "light-sensitivity",
  "nausea", "vomiting", "diarrhea", "abdominal-pain",
  "excessive-thirst", "frequent-urination",
];

const src = (label, publisher, url) => ({ label, publisher, url });
const SOURCES = {
  "cdc-flu": src("Influenza signs and symptoms", "CDC", "https://www.cdc.gov/flu/signs-symptoms/index.html"),
  "cdc-flu-burden": src("Estimated influenza burden in the United States", "CDC", "https://www.cdc.gov/flu-burden/"),
  "cdc-flu-ve": src("How well flu vaccines work", "CDC", "https://www.cdc.gov/flu-vaccines-work/"),
  "cdc-covid": src("COVID-19 symptoms", "CDC", "https://www.cdc.gov/covid/signs-symptoms/index.html"),
  "who-covid": src("COVID-19 clinical features", "WHO", "https://www.who.int/health-topics/coronavirus"),
  "cdc-cold": src("About the common cold", "CDC", "https://www.cdc.gov/common-cold/"),
  "aaaai-rhinitis": src("Rhinitis (hay fever) overview", "AAAAI", "https://www.aaaai.org/conditions-treatments/allergies/rhinitis"),
  "cdc-nhis": src("National Health Interview Survey (hay fever, smoking, general prevalence)", "CDC / NCHS", "https://www.cdc.gov/nchs/nhis/"),
  "idsa-gas": src("Clinical practice guideline for group A streptococcal pharyngitis", "IDSA", "https://www.idsociety.org/practice-guideline/streptococcal-pharyngitis/"),
  "cdc-bronchitis": src("Bronchitis (chest cold)", "CDC", "https://www.cdc.gov/antibiotic-use/community/for-patients/common-illnesses/bronchitis.html"),
  "ats-idsa-cap": src("Diagnosis and treatment of adults with community-acquired pneumonia", "ATS / IDSA", "https://www.atsjournals.org/doi/10.1164/rccm.201908-1581ST"),
  "cdc-pneumonia": src("Pneumonia risk factors", "CDC", "https://www.cdc.gov/pneumonia/"),
  "cdc-norovirus": src("Norovirus: symptoms and burden", "CDC", "https://www.cdc.gov/norovirus/"),
  "ichd-3": src("International Classification of Headache Disorders, 3rd edition", "IHS", "https://ichd-3.org/"),
  "cdc-diabetes": src("Diabetes symptoms and risk factors", "CDC", "https://www.cdc.gov/diabetes/"),
  "cdc-smoking": src("Cigarette smoking among adults", "CDC", "https://www.cdc.gov/tobacco/"),
  "cdc-fluvaxview": src("Influenza vaccination coverage", "CDC", "https://www.cdc.gov/fluvaxview/"),
  census: src("Age and sex composition of the population", "US Census Bureau", "https://www.census.gov/topics/population/age-and-sex.html"),
  "cdc-nhanes": src("Adult obesity facts (BMI distribution)", "CDC / NCHS", "https://www.cdc.gov/obesity/data/adult.html"),
  calendar: src("Four equal seasons", "Calendar", "https://www.timeanddate.com/calendar/aboutseasons.html"),
  "expert-estimate": src("Working estimate pending a local data source", "MediBayes", null),
};

// ---- Priors: P(D) for a person presenting with respiratory/GI/neurological complaints -----------------
const PRIORS = {
  influenza: [0.08, "cdc-flu-burden", false],
  "common-cold": [0.17, "expert-estimate", true],
  "covid-19": [0.06, "expert-estimate", true],
  "allergic-rhinitis": [0.08, "cdc-nhis", false],
  "strep-throat": [0.03, "idsa-gas", false],
  bronchitis: [0.04, "expert-estimate", true],
  pneumonia: [0.015, "expert-estimate", true],
  gastroenteritis: [0.06, "cdc-norovirus", false],
  migraine: [0.06, "expert-estimate", true],
  "type-2-diabetes": [0.035, "expert-estimate", true],
  other: [0.37, "expert-estimate", true],
};

// ---- Likelihoods: P(symptom | disease), columns follow SYMPTOMS order -----------------------------------
//        fev   fat   mus   sor   run   snz   smell | cou   dry   sob   chest | head  itch  blur  light | nau   vom   dia   abd  | thirst urine
const L = {
  influenza:           [0.80, 0.85, 0.80, 0.55, 0.50, 0.30, 0.05, 0.90, 0.60, 0.10, 0.10, 0.70, 0.05, 0.02, 0.08, 0.15, 0.10, 0.08, 0.06, 0.05, 0.03],
  "common-cold":       [0.10, 0.40, 0.25, 0.70, 0.90, 0.75, 0.10, 0.60, 0.25, 0.03, 0.04, 0.30, 0.10, 0.01, 0.03, 0.03, 0.02, 0.02, 0.02, 0.03, 0.02],
  "covid-19":          [0.58, 0.65, 0.45, 0.40, 0.35, 0.15, 0.40, 0.65, 0.50, 0.25, 0.12, 0.50, 0.05, 0.02, 0.05, 0.15, 0.07, 0.20, 0.08, 0.04, 0.02],
  "allergic-rhinitis": [0.01, 0.35, 0.05, 0.30, 0.90, 0.90, 0.15, 0.25, 0.20, 0.05, 0.02, 0.25, 0.70, 0.04, 0.04, 0.02, 0.01, 0.01, 0.01, 0.02, 0.01],
  "strep-throat":      [0.65, 0.40, 0.25, 0.95, 0.10, 0.05, 0.02, 0.10, 0.08, 0.02, 0.02, 0.45, 0.02, 0.01, 0.03, 0.20, 0.15, 0.03, 0.25, 0.02, 0.01],
  bronchitis:          [0.15, 0.55, 0.30, 0.35, 0.40, 0.15, 0.03, 0.98, 0.45, 0.30, 0.35, 0.30, 0.03, 0.01, 0.02, 0.05, 0.03, 0.02, 0.02, 0.02, 0.01],
  pneumonia:           [0.75, 0.70, 0.35, 0.15, 0.12, 0.05, 0.03, 0.88, 0.35, 0.70, 0.45, 0.30, 0.01, 0.02, 0.03, 0.25, 0.15, 0.15, 0.10, 0.05, 0.03],
  gastroenteritis:     [0.40, 0.60, 0.35, 0.05, 0.03, 0.02, 0.01, 0.04, 0.03, 0.03, 0.03, 0.30, 0.01, 0.03, 0.03, 0.85, 0.75, 0.92, 0.85, 0.30, 0.03],
  migraine:            [0.01, 0.50, 0.15, 0.02, 0.10, 0.03, 0.03, 0.02, 0.02, 0.02, 0.03, 0.99, 0.02, 0.35, 0.85, 0.75, 0.30, 0.05, 0.08, 0.05, 0.03],
  "type-2-diabetes":   [0.02, 0.65, 0.20, 0.03, 0.03, 0.02, 0.02, 0.05, 0.04, 0.08, 0.05, 0.20, 0.03, 0.40, 0.05, 0.12, 0.05, 0.08, 0.10, 0.60, 0.65],
  other:               [0.03, 0.20, 0.10, 0.08, 0.08, 0.08, 0.01, 0.10, 0.06, 0.04, 0.04, 0.15, 0.06, 0.04, 0.03, 0.06, 0.02, 0.05, 0.07, 0.04, 0.06],
};

// Symptoms whose value is a rounded midpoint of a published range (isAssumed=false); the rest are estimates.
const PUBLISHED = {
  influenza: ["cdc-flu", ["fever", "cough", "fatigue", "sore-throat", "runny-nose", "headache", "muscle-aches"]],
  "common-cold": ["cdc-cold", ["sore-throat", "runny-nose", "sneezing", "cough", "fever"]],
  "covid-19": ["who-covid", ["fever", "cough", "fatigue", "sore-throat", "runny-nose", "headache", "muscle-aches", "loss-of-smell", "shortness-of-breath", "nausea", "vomiting", "diarrhea"]],
  "allergic-rhinitis": ["aaaai-rhinitis", ["runny-nose", "sneezing", "itchy-eyes", "cough", "fever"]],
  "strep-throat": ["idsa-gas", ["sore-throat", "fever", "headache", "nausea", "vomiting", "abdominal-pain", "cough", "runny-nose"]],
  bronchitis: ["cdc-bronchitis", ["cough", "fatigue", "sore-throat", "fever", "shortness-of-breath", "chest-pain", "headache", "muscle-aches"]],
  pneumonia: ["ats-idsa-cap", ["cough", "fever", "shortness-of-breath", "chest-pain", "fatigue", "muscle-aches", "headache", "nausea", "vomiting", "diarrhea"]],
  gastroenteritis: ["cdc-norovirus", ["nausea", "vomiting", "diarrhea", "abdominal-pain", "fever", "headache", "muscle-aches"]],
  migraine: ["ichd-3", ["headache", "nausea", "vomiting", "light-sensitivity", "blurred-vision", "fatigue"]],
  "type-2-diabetes": ["cdc-diabetes", ["excessive-thirst", "frequent-urination", "blurred-vision", "fatigue", "nausea"]],
  other: ["expert-estimate", []],
};

// ---- Risk factors ----------------------------------------------------------------------------------------
const RISK = {
  age: {
    label: "Age group",
    states: [["child", "Child", "0–17 years"], ["adult", "Adult", "18–64 years"], ["older", "Older adult", "65 years and over"]],
    population: [[0.22, "census", false], [0.62, "census", false], [0.16, "census", false]],
  },
  smoker: {
    label: "Smoker",
    states: [["yes", "Smoker", "Smokes cigarettes now"], ["no", "Non-smoker", "Does not smoke"]],
    population: [[0.14, "cdc-smoking", false], [0.86, "cdc-smoking", false]],
  },
  vaccinated: {
    label: "Vaccinated",
    states: [["yes", "Vaccinated", "Flu and COVID-19 shots up to date"], ["no", "Not vaccinated", "Not up to date"]],
    population: [[0.5, "cdc-fluvaxview", false], [0.5, "cdc-fluvaxview", false]],
  },
  season: {
    label: "Season",
    states: [["winter", "Winter", "December to February"], ["spring", "Spring", "March to May"], ["summer", "Summer", "June to August"], ["autumn", "Autumn", "September to November"]],
    population: [[0.25, "calendar", false], [0.25, "calendar", false], [0.25, "calendar", false], [0.25, "calendar", false]],
  },
  bmi: {
    label: "BMI category",
    states: [["healthy", "Under 25", "Healthy range"], ["overweight", "25 to 29.9", "Overweight"], ["obese", "30 or more", "Obesity range"]],
    population: [[0.29, "cdc-nhanes", false], [0.31, "cdc-nhanes", false], [0.4, "cdc-nhanes", false]],
  },
  family: {
    label: "Family history",
    states: [["yes", "Family history", "Close relative with migraine, allergy or diabetes"], ["no", "No family history", "No such relatives"]],
    population: [[0.35, "expert-estimate", true], [0.65, "expert-estimate", true]],
  },
};

// Risk multipliers (relative odds on the prior). Arrays follow the state order above.
// [age, smoker, vaccinated, season, bmi, family]
const M = {
  influenza:           [[1.3, 1, 1.2], [1.15, 1], [0.45, 1], [2.0, 0.8, 0.25, 1.0], [1, 1, 1.1], [1, 1]],
  "common-cold":       [[1.6, 1, 0.8], [1.1, 1], [1, 1], [1.4, 1.0, 0.6, 1.2], [1, 1, 1], [1, 1]],
  "covid-19":          [[0.8, 1, 1.3], [1.2, 1], [0.5, 1], [1.4, 0.9, 1.1, 1.0], [1, 1.05, 1.2], [1, 1]],
  "allergic-rhinitis": [[1.2, 1, 0.6], [1, 1], [1, 1], [0.4, 2.5, 1.2, 1.5], [1, 1, 1], [2.2, 1]],
  "strep-throat":      [[2.5, 0.8, 0.4], [1, 1], [1, 1], [1.5, 1.4, 0.5, 0.9], [1, 1, 1], [1, 1]],
  bronchitis:          [[0.8, 1, 1.3], [2.5, 1], [0.85, 1], [1.6, 0.9, 0.5, 1.1], [1, 1, 1], [1, 1]],
  pneumonia:           [[0.8, 0.7, 3.0], [2.0, 1], [0.6, 1], [1.6, 0.9, 0.6, 1.0], [1, 1.1, 1.3], [1, 1]],
  gastroenteritis:     [[1.8, 1, 1], [1, 1], [0.8, 1], [1.5, 1, 1, 0.9], [1, 1, 1], [1, 1]],
  migraine:            [[0.5, 1.4, 0.6], [1, 1], [1, 1], [1, 1, 1, 1], [1, 1.1, 1.3], [2.0, 1]],
  "type-2-diabetes":   [[0.05, 0.7, 2.5], [1.3, 1], [1, 1], [1, 1, 1, 1], [0.4, 1.0, 2.8], [2.4, 1]],
  other:               [[1, 1, 1], [1, 1], [1, 1], [1, 1, 1, 1], [1, 1, 1], [1, 1]],
};
const FACTORS = ["age", "smoker", "vaccinated", "season", "bmi", "family"];

// Which (disease, factor) multipliers rest on published effect sizes.
const PUBLISHED_RISK = {
  influenza: { vaccinated: "cdc-flu-ve" },
  "covid-19": { vaccinated: "cdc-covid" },
  bronchitis: { smoker: "cdc-bronchitis" },
  pneumonia: { age: "cdc-pneumonia", smoker: "cdc-pneumonia", vaccinated: "cdc-pneumonia" },
  "type-2-diabetes": { age: "cdc-diabetes", bmi: "cdc-diabetes", family: "cdc-diabetes" },
  "allergic-rhinitis": { family: "aaaai-rhinitis" },
  migraine: { family: "ichd-3" },
};

// Joint-CPT interaction terms: effects that are NOT the product of the single-factor multipliers.
// Only the Bayesian network uses these (Naive Bayes treats risk factors as independent adjusters).
const INTERACTIONS = [
  ["influenza", { vaccinated: "yes", age: "older" }, 1.25],
  ["covid-19", { vaccinated: "no", age: "older" }, 1.3],
  ["bronchitis", { smoker: "yes", season: "winter" }, 1.3],
  ["pneumonia", { smoker: "yes", age: "older" }, 1.5],
  ["allergic-rhinitis", { family: "yes", season: "spring" }, 1.4],
  ["strep-throat", { age: "child", season: "winter" }, 1.2],
  ["migraine", { age: "adult", family: "yes" }, 1.3],
  ["type-2-diabetes", { bmi: "obese", family: "yes" }, 1.5],
  ["type-2-diabetes", { age: "older", bmi: "obese" }, 1.3],
];

const prov = (value, source, isAssumed) => ({ value, source, isAssumed });

const priors = {};
for (const d of DISEASES) priors[d] = prov(...PRIORS[d]);
const total = Object.values(PRIORS).reduce((a, [v]) => a + v, 0);
if (Math.abs(total - 1) > 1e-9) throw new Error(`priors sum to ${total}`);

const likelihoods = {};
for (const d of DISEASES) {
  const [source, list] = PUBLISHED[d];
  likelihoods[d] = {};
  SYMPTOMS.forEach((s, i) => {
    const published = list.includes(s);
    likelihoods[d][s] = prov(L[d][i], published ? source : "expert-estimate", !published);
  });
}

const riskFactors = {};
for (const f of FACTORS) {
  const r = RISK[f];
  const population = {};
  r.states.forEach(([id], i) => (population[id] = prov(...r.population[i])));
  const sum = Object.values(population).reduce((a, p) => a + p.value, 0);
  if (Math.abs(sum - 1) > 1e-9) throw new Error(`population ${f} sums to ${sum}`);
  riskFactors[f] = { label: r.label, states: r.states.map(([id, label, detail]) => ({ id, label, detail })), population };
}

const riskMultipliers = {};
for (const d of DISEASES) {
  riskMultipliers[d] = {};
  FACTORS.forEach((f, fi) => {
    riskMultipliers[d][f] = {};
    const pubSource = PUBLISHED_RISK[d]?.[f];
    RISK[f].states.forEach(([id], si) => {
      riskMultipliers[d][f][id] = prov(M[d][fi][si], pubSource ?? "expert-estimate", !pubSource);
    });
  });
}

const cptInteractions = INTERACTIONS.map(([disease, when, m]) => ({ disease, when, multiplier: prov(m, "expert-estimate", true) }));

const model = {
  version: "1.0.0",
  description: "Priors, 11x21 likelihoods, risk multipliers and joint-CPT interactions for MediBayes.",
  sources: SOURCES,
  priors,
  likelihoods,
  riskFactors,
  riskMultipliers,
  cptInteractions,
};

mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/model.json", JSON.stringify(model, null, 1) + "\n");
console.log("model.json written:", Object.keys(likelihoods).length, "diseases x", SYMPTOMS.length, "symptoms");
