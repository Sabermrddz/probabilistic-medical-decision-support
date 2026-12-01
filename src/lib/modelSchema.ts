import { z } from "zod";
import { DISEASE_IDS, RISK_FACTOR_IDS, RISK_STATES, SYMPTOM_IDS } from "./ids";

const diseaseKey = z.enum(DISEASE_IDS);
const symptomKey = z.enum(SYMPTOM_IDS);
const factorKey = z.enum(RISK_FACTOR_IDS);

const probability = z.number().gt(0).lt(1);
const multiplier = z.number().gt(0).lte(20);

/** Every number in the model carries where it came from and whether it is a working estimate. */
function withProvenance<T extends z.ZodType>(value: T) {
  return z.object({ value, source: z.string().min(1), isAssumed: z.boolean() });
}

export const SourceSchema = z.object({
  label: z.string().min(1),
  publisher: z.string().min(1),
  url: z.url().nullable(),
});

export const RawModelSchema = z
  .object({
    version: z.string(),
    description: z.string(),
    sources: z.record(z.string(), SourceSchema),
    priors: z.record(diseaseKey, withProvenance(probability)),
    likelihoods: z.record(diseaseKey, z.record(symptomKey, withProvenance(probability))),
    riskFactors: z.record(
      factorKey,
      z.object({
        label: z.string(),
        states: z.array(z.object({ id: z.string(), label: z.string(), detail: z.string() })),
        population: z.record(z.string(), withProvenance(probability)),
      }),
    ),
    riskMultipliers: z.record(diseaseKey, z.record(factorKey, z.record(z.string(), withProvenance(multiplier)))),
    cptInteractions: z.array(
      z.object({
        disease: diseaseKey,
        when: z.partialRecord(factorKey, z.string()),
        multiplier: withProvenance(multiplier),
      }),
    ),
  })
  .superRefine((m, ctx) => {
    const issue = (message: string, path: (string | number)[]) => ctx.addIssue({ code: "custom", message, path });

    const priorSum = DISEASE_IDS.reduce((acc, d) => acc + m.priors[d].value, 0);
    if (Math.abs(priorSum - 1) > 1e-6) issue(`priors must sum to 1, got ${priorSum}`, ["priors"]);

    for (const f of RISK_FACTOR_IDS) {
      const expected: readonly string[] = RISK_STATES[f];
      const declared = m.riskFactors[f].states.map((s) => s.id);
      if (declared.join("|") !== expected.join("|")) issue(`states of ${f} must be ${expected.join(", ")}`, ["riskFactors", f]);

      const popSum = expected.reduce((acc, s) => acc + (m.riskFactors[f].population[s]?.value ?? 0), 0);
      if (Math.abs(popSum - 1) > 1e-6) issue(`population of ${f} must sum to 1, got ${popSum}`, ["riskFactors", f, "population"]);

      for (const d of DISEASE_IDS) {
        for (const s of expected) {
          if (!m.riskMultipliers[d][f][s]) issue(`missing multiplier ${d}/${f}/${s}`, ["riskMultipliers", d, f, s]);
        }
      }
    }

    for (const [i, it] of m.cptInteractions.entries()) {
      for (const [f, s] of Object.entries(it.when)) {
        const allowed: readonly string[] = RISK_STATES[f as keyof typeof RISK_STATES];
        if (!allowed.includes(s)) issue(`interaction ${i} has invalid state ${f}=${s}`, ["cptInteractions", i]);
      }
    }

    const known = new Set(Object.keys(m.sources));
    const check = (source: string, path: (string | number)[]) => {
      if (!known.has(source)) issue(`unknown source "${source}"`, path);
    };
    for (const d of DISEASE_IDS) {
      check(m.priors[d].source, ["priors", d]);
      for (const s of SYMPTOM_IDS) check(m.likelihoods[d][s].source, ["likelihoods", d, s]);
    }
  });

export type RawModel = z.infer<typeof RawModelSchema>;
export type Source = z.infer<typeof SourceSchema>;
