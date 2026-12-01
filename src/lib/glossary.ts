import { z } from "zod";
import glossaryJson from "@/data/glossary.json";
import { BODY_SYSTEM_IDS, DISEASE_IDS, SYMPTOM_IDS, SYMPTOM_SYSTEM, type BodySystemId, type DiseaseId, type SymptomId } from "./ids";

const sentenceCount = (t: string) => (t.match(/[.!?](\s|$)/g) ?? []).length;
const shortSentences = (t: string) =>
  t
    .split(/(?<=[.!?])\s+/)
    .every((s) => s.trim().split(/\s+/).length <= 30);

const shortText = z
  .string()
  .min(10)
  .refine((t) => sentenceCount(t) <= 2, "at most 2 sentences")
  .refine(shortSentences, "sentences must be short");

export const GlossarySchema = z
  .object({
    systems: z.record(z.enum(BODY_SYSTEM_IDS), z.object({ label: z.string().min(2), blurb: z.string().min(2) })),
    symptoms: z.record(
      z.enum(SYMPTOM_IDS),
      z.object({
        name: z.string().min(2),
        system: z.enum(BODY_SYSTEM_IDS),
        definition: shortText,
        example: z.string().min(10),
      }),
    ),
    diseases: z.record(
      z.enum(DISEASE_IDS),
      z.object({
        name: z.string().min(2),
        description: z.string().min(20),
        usual: z.string().min(10),
        per100: z.number().positive().nullable(),
        per100Note: z.string(),
        confirmationTest: z.string().nullable(),
      }),
    ),
  })
  .superRefine((g, ctx) => {
    for (const s of SYMPTOM_IDS) {
      if (g.symptoms[s].system !== SYMPTOM_SYSTEM[s]) {
        ctx.addIssue({ code: "custom", message: `system mismatch for ${s}`, path: ["symptoms", s, "system"] });
      }
    }
  });

export type Glossary = z.infer<typeof GlossarySchema>;
export const GLOSSARY: Glossary = GlossarySchema.parse(glossaryJson);

export const symptomName = (id: SymptomId): string => GLOSSARY.symptoms[id].name;
export const diseaseName = (id: DiseaseId): string => GLOSSARY.diseases[id].name;
export const systemLabel = (id: BodySystemId): string => GLOSSARY.systems[id].label;

export const SYMPTOMS_BY_SYSTEM: Record<BodySystemId, SymptomId[]> = (() => {
  const out = Object.fromEntries(BODY_SYSTEM_IDS.map((s) => [s, [] as SymptomId[]])) as Record<BodySystemId, SymptomId[]>;
  for (const s of SYMPTOM_IDS) out[SYMPTOM_SYSTEM[s]].push(s);
  return out;
})();
