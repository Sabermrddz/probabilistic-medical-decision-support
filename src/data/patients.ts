import type { Profile, SymptomId, SymptomState } from "@/lib/ids";

export type PatientId = "mild" | "classic" | "ambiguous";

export interface TestPatient {
  id: PatientId;
  name: string;
  age: number;
  kind: string;
  summary: string;
  story: string;
  profile: Profile;
  /** Insertion order is the order the symptoms were reported. */
  symptoms: Partial<Record<SymptomId, SymptomState>>;
}

export const PATIENTS: TestPatient[] = [
  {
    id: "mild",
    name: "Maya",
    age: 24,
    kind: "Mild",
    summary: "Stuffy nose and sneezing, no fever",
    story: "Two days of a stuffy nose and scratchy throat after a week of late nights. She feels annoyed more than ill, and has no fever or body aches.",
    profile: { age: "adult", smoker: "no", vaccinated: "yes", season: "autumn", bmi: null, family: null },
    symptoms: {
      "runny-nose": "present",
      sneezing: "present",
      "sore-throat": "present",
      cough: "present",
      fever: "absent",
      headache: "absent",
      "muscle-aches": "absent",
      "shortness-of-breath": "absent",
    },
  },
  {
    id: "classic",
    name: "Daniel",
    age: 41,
    kind: "Classic",
    summary: "Sudden fever, aches and dry cough in winter",
    story: "Woke up with chills and aching muscles. It hit within hours, and half of his office is out sick. No sneezing, no stomach upset, no itchy eyes.",
    profile: { age: "adult", smoker: "no", vaccinated: "no", season: "winter", bmi: "overweight", family: "no" },
    symptoms: {
      fever: "present",
      cough: "present",
      "dry-cough": "present",
      "muscle-aches": "present",
      fatigue: "present",
      headache: "present",
      "sore-throat": "present",
      sneezing: "absent",
      nausea: "absent",
      "itchy-eyes": "absent",
    },
  },
  {
    id: "ambiguous",
    name: "Karim",
    age: 67,
    kind: "Ambiguous",
    summary: "Fever, heavy cough and tight breathing",
    story: "A week of fever and a cough that is getting heavier. Breathing feels tighter on the stairs. Several conditions fit, so the two methods weigh the risk factors differently.",
    profile: { age: "older", smoker: "yes", vaccinated: "no", season: "winter", bmi: "obese", family: "no" },
    symptoms: {
      fever: "present",
      cough: "present",
      fatigue: "present",
      "shortness-of-breath": "present",
      "muscle-aches": "present",
      headache: "present",
      "chest-pain": "absent",
      sneezing: "absent",
      "sore-throat": "absent",
    },
  },
];

export const isPatientId = (v: string): v is PatientId => PATIENTS.some((p) => p.id === v);
