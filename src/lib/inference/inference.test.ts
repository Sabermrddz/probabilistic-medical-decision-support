import { describe, expect, it } from "vitest";
import { GLOSSARY } from "@/lib/glossary";
import {
  DISEASE_IDS,
  RISK_FACTOR_IDS,
  SYMPTOM_IDS,
  emptyEvidence,
  emptyProfile,
  type DiseaseId,
  type Profile,
  type SymptomId,
  type SymptomState,
} from "@/lib/ids";
import { MODEL, RAW_MODEL, parseModel, resolveModel, type Model } from "@/lib/model";
import { fromIds } from "@/lib/utils";
import {
  bayesNetExample,
  decide,
  enumerateAssignments,
  infer,
  naiveBayesExample,
  nextQuestion,
  type Evidence,
} from "@/lib/inference";

function evidence(symptoms: Partial<Record<SymptomId, SymptomState>>, profile: Partial<Profile> = {}): Evidence {
  return { symptoms: { ...emptyEvidence(), ...symptoms }, profile: { ...emptyProfile(), ...profile } };
}

const KNOWN_PROFILE: Profile = { age: "adult", smoker: "no", vaccinated: "no", season: "winter", bmi: "overweight", family: "no" };
const FLU_LIKE = evidence({ fever: "present", cough: "present", "muscle-aches": "present", fatigue: "present", "runny-nose": "absent" }, KNOWN_PROFILE);

/** Two-hypothesis model that reproduces the textbook example: P(Flu)=0.10 etc. */
function textbookModel(): Model {
  const tiny = 1e-12;
  const prior = fromIds(DISEASE_IDS, (d) => (d === "influenza" ? 0.1 : d === "other" ? 0.9 - 9 * tiny : tiny));
  const likelihood = fromIds(DISEASE_IDS, (d) =>
    fromIds(SYMPTOM_IDS, (s) => {
      if (d === "influenza") return s === "fever" ? 0.8 : s === "cough" ? 0.7 : 0.5;
      if (d === "other") return s === "fever" ? 0.1 : s === "cough" ? 0.2 : 0.5;
      return 0.001;
    }),
  );
  return { ...MODEL, prior, likelihood };
}

describe("worked example", () => {
  it("P(Flu)=0.10, P(Fever|Flu)=0.8 ... gives 0.056 / (0.056 + 0.018) = 0.7568", () => {
    const ex = naiveBayesExample();
    expect(ex.chains[0].score).toBeCloseTo(0.056, 10);
    expect(ex.chains[1].score).toBeCloseTo(0.018, 10);
    expect(ex.total).toBeCloseTo(0.074, 10);
    expect(ex.posteriorFlu.toFixed(4)).toBe("0.7568");
  });

  it("the engine reproduces 0.7568 on the same numbers", () => {
    const r = infer(textbookModel(), evidence({ fever: "present", cough: "present" }), "naive-bayes");
    expect(r.posterior.influenza.toFixed(4)).toBe("0.7568");
  });

  it("the 3-node network example enumerates to P(Flu | Fever) = 0.0576 / 0.1504", () => {
    const ex = bayesNetExample();
    expect(ex.rows).toHaveLength(4);
    expect(ex.sumFlu).toBeCloseTo(0.0576, 10);
    expect(ex.total).toBeCloseTo(0.1504, 10);
    expect(ex.posteriorFlu.toFixed(4)).toBe("0.3830");
  });
});

describe("posteriors", () => {
  const cases: Evidence[] = [
    evidence({}),
    FLU_LIKE,
    evidence({ headache: "present", "light-sensitivity": "present", nausea: "present" }),
    evidence({ "excessive-thirst": "present", "frequent-urination": "present", "blurred-vision": "present", fever: "absent" }, { age: "older", bmi: "obese", family: "yes" }),
  ];

  it.each(cases.map((c, i) => [i, c] as const))("sum to 1 for both methods (case %i)", (_, c) => {
    for (const method of ["naive-bayes", "bayesian-network"] as const) {
      const r = infer(MODEL, c, method);
      const sum = DISEASE_IDS.reduce((a, d) => a + r.posterior[d], 0);
      expect(sum).toBeCloseTo(1, 12);
      expect(r.top5).toHaveLength(5);
      expect(r.ranking[0].p).toBeGreaterThanOrEqual(r.ranking[1].p);
      for (const d of DISEASE_IDS) expect(r.posterior[d]).toBeGreaterThan(0);
    }
  });

  it("with no evidence the posterior equals the risk-adjusted prior", () => {
    const r = infer(MODEL, evidence({}, KNOWN_PROFILE), "naive-bayes");
    for (const d of DISEASE_IDS) expect(r.posterior[d]).toBeCloseTo(r.adjustedPrior[d], 12);
  });

  it("risk factors move the prior in the expected direction", () => {
    const winter = infer(MODEL, evidence({}, { ...KNOWN_PROFILE, season: "winter" }), "naive-bayes");
    const summer = infer(MODEL, evidence({}, { ...KNOWN_PROFILE, season: "summer" }), "naive-bayes");
    expect(winter.adjustedPrior.influenza).toBeGreaterThan(summer.adjustedPrior.influenza);
    expect(summer.adjustedPrior["allergic-rhinitis"]).toBeGreaterThan(winter.adjustedPrior["allergic-rhinitis"]);
  });
});

describe("Unknown changes nothing", () => {
  it("explicit unknown equals leaving the symptom out (both methods)", () => {
    const a = evidence({ fever: "present", cough: "present" }, KNOWN_PROFILE);
    const b = evidence({ fever: "present", cough: "present", headache: "unknown", nausea: "unknown" }, KNOWN_PROFILE);
    for (const method of ["naive-bayes", "bayesian-network"] as const) {
      const ra = infer(MODEL, a, method);
      const rb = infer(MODEL, b, method);
      for (const d of DISEASE_IDS) expect(rb.posterior[d]).toBe(ra.posterior[d]);
    }
  });

  it("matches brute-force marginalization over every hidden symptom assignment", () => {
    const observed: Partial<Record<SymptomId, SymptomState>> = { fever: "present", cough: "absent", headache: "present", nausea: "present" };
    const hidden = SYMPTOM_IDS.filter((s) => !(s in observed));
    const e = evidence(observed, KNOWN_PROFILE);
    const engine = infer(MODEL, e, "naive-bayes");

    const adjusted = engine.adjustedPrior;
    const joint = fromIds(DISEASE_IDS, () => 0);
    const total = 1 << hidden.length;
    for (const d of DISEASE_IDS) {
      let sum = 0;
      for (let mask = 0; mask < total; mask++) {
        let p = adjusted[d];
        for (const [s, st] of Object.entries(observed) as Array<[SymptomId, SymptomState]>) p *= st === "present" ? MODEL.likelihood[d][s] : 1 - MODEL.likelihood[d][s];
        hidden.forEach((s, i) => {
          p *= mask & (1 << i) ? MODEL.likelihood[d][s] : 1 - MODEL.likelihood[d][s];
        });
        sum += p;
      }
      joint[d] = sum;
    }
    const z = DISEASE_IDS.reduce((a, d) => a + joint[d], 0);
    for (const d of DISEASE_IDS) expect(engine.posterior[d]).toBeCloseTo(joint[d] / z, 10);
  });
});

describe("Naive Bayes vs Bayesian network", () => {
  const noInteractions: Model = { ...MODEL, interactions: [] };

  it("agree exactly when risk factors are fixed and the structure is equivalent", () => {
    for (const e of [FLU_LIKE, evidence({ headache: "present", nausea: "present" }, { ...KNOWN_PROFILE, family: "yes" })]) {
      const nb = infer(noInteractions, e, "naive-bayes");
      const bn = infer(noInteractions, e, "bayesian-network");
      for (const d of DISEASE_IDS) expect(bn.posterior[d]).toBeCloseTo(nb.posterior[d], 12);
    }
  });

  it("differ where the network has joint risk interactions", () => {
    const e = evidence(
      { "excessive-thirst": "present", "frequent-urination": "present", fatigue: "present" },
      { age: "older", smoker: "no", vaccinated: "yes", season: "autumn", bmi: "obese", family: "yes" },
    );
    const nb = infer(MODEL, e, "naive-bayes");
    const bn = infer(MODEL, e, "bayesian-network");
    expect(bn.posterior["type-2-diabetes"]).toBeGreaterThan(nb.posterior["type-2-diabetes"]);
  });

  it("enumerates one joint row per risk-factor assignment and disease", () => {
    expect(enumerateAssignments(MODEL, KNOWN_PROFILE)).toHaveLength(1);
    expect(enumerateAssignments(MODEL, { ...KNOWN_PROFILE, season: null })).toHaveLength(4);
    expect(enumerateAssignments(MODEL, emptyProfile())).toHaveLength(288);
    const weight = enumerateAssignments(MODEL, emptyProfile()).reduce((a, x) => a + x.weight, 0);
    expect(weight).toBeCloseTo(1, 12);
  });
});

describe("math trace equals engine output", () => {
  const profiles: Profile[] = [KNOWN_PROFILE, { ...KNOWN_PROFILE, season: null, bmi: null }];

  for (const method of ["naive-bayes", "bayesian-network"] as const) {
    for (const [i, profile] of profiles.entries()) {
      it(`${method}, profile ${i}`, () => {
        const e: Evidence = { symptoms: FLU_LIKE.symptoms, profile };
        const r = infer(MODEL, e, method);
        const t = r.trace;
        expect(t.step5).toHaveLength(DISEASE_IDS.length);
        for (const row of t.step5) {
          expect(row.posterior).toBeCloseTo(r.posterior[row.disease], 10);
          expect(row.score / row.total).toBeCloseTo(row.posterior, 14);
        }
        expect(t.step4.total).toBeCloseTo(DISEASE_IDS.reduce((a, d) => a + t.step4.scores[d], 0), 14);
        for (const row of t.step3) {
          const last = row.steps.at(-1);
          if (last && method === "naive-bayes") expect(last.after).toBeCloseTo(t.step4.scores[row.disease], 14);
          expect(Math.exp(row.logScore)).toBeCloseTo(row.score, 10);
        }
        expect(t.observed).toHaveLength(5);
        expect(t.skipped).toHaveLength(SYMPTOM_IDS.length - 5);
        if (t.method === "bayesian-network") {
          expect(t.enumeration).toHaveLength(t.step1.assignments.length * DISEASE_IDS.length);
          for (const d of DISEASE_IDS) {
            const s = t.enumeration.filter((x) => x.disease === d).reduce((a, x) => a + x.joint, 0);
            expect(s).toBeCloseTo(t.step4.scores[d], 14);
          }
        } else {
          const sum = t.step1.rows.reduce((a, x) => a + x.normalized, 0);
          expect(sum).toBeCloseTo(1, 12);
        }
      });
    }
  }
});

describe("contributions and decision support", () => {
  it("fever present pushes influenza up and common cold down relative to the field", () => {
    const r = infer(MODEL, evidence({ fever: "present" }, KNOWN_PROFILE), "naive-bayes");
    const flu = r.contributions.influenza.find((c) => c.symptom === "fever");
    const cold = r.contributions["common-cold"].find((c) => c.symptom === "fever");
    expect(flu?.logOdds).toBeGreaterThan(0);
    expect(cold?.logOdds).toBeLessThan(0);
  });

  it("suggests a confirmation test above 70% and flags red-flag combinations", () => {
    const strong = evidence({ "sore-throat": "present", fever: "present", cough: "absent", "runny-nose": "absent", headache: "present", "abdominal-pain": "present" }, { ...KNOWN_PROFILE, age: "child" });
    const r = infer(MODEL, strong, "naive-bayes");
    const d = decide(r, strong.symptoms);
    expect(r.ranking[0].p > 0.7 ? d.confirmation !== null : d.confirmation === null).toBe(true);

    const flagged = evidence({ "shortness-of-breath": "present", "chest-pain": "present" });
    const df = decide(infer(MODEL, flagged, "naive-bayes"), flagged.symptoms);
    expect(df.redFlags.map((x) => x.id)).toContain("breath-chest");
  });

  it("best next question separates the top two diseases", () => {
    const e = evidence({ headache: "present" });
    const r = infer(MODEL, e, "naive-bayes");
    const q = nextQuestion(MODEL, r, e.symptoms);
    expect(q).not.toBeNull();
    if (q) {
      expect(e.symptoms[q.symptom]).toBe("unknown");
      expect(Math.abs(q.pFirst - q.pSecond)).toBeGreaterThan(0.3);
    }
  });
});

describe("model and glossary", () => {
  it("model.json validates and every value has provenance", () => {
    expect(RAW_MODEL.version).toBeTruthy();
    for (const d of DISEASE_IDS) {
      expect(Object.keys(RAW_MODEL.likelihoods[d])).toHaveLength(21);
      for (const s of SYMPTOM_IDS) {
        const cell = RAW_MODEL.likelihoods[d][s];
        expect(cell.source).toBeTruthy();
        expect(typeof cell.isAssumed).toBe("boolean");
      }
    }
    expect(DISEASE_IDS).toHaveLength(11);
    expect(SYMPTOM_IDS).toHaveLength(21);
    expect(RISK_FACTOR_IDS).toHaveLength(6);
  });

  it("rejects a model whose priors do not sum to 1", () => {
    const bad = structuredClone(RAW_MODEL);
    bad.priors.influenza.value = 0.5;
    expect(() => parseModel(bad)).toThrow();
    expect(() => resolveModel(parseModel(structuredClone(RAW_MODEL)))).not.toThrow();
  });

  it("glossary covers every symptom and disease with short definitions", () => {
    for (const s of SYMPTOM_IDS) {
      const g = GLOSSARY.symptoms[s];
      expect(g.name.length).toBeGreaterThan(2);
      expect(g.example.length).toBeGreaterThan(10);
      expect((g.definition.match(/[.!?](\s|$)/g) ?? []).length).toBeLessThanOrEqual(2);
    }
    for (const d of DISEASE_IDS as readonly DiseaseId[]) {
      expect(GLOSSARY.diseases[d].description.length).toBeGreaterThan(20);
    }
  });
});
