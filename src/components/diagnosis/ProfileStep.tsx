"use client";

import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SlidingToggle } from "@/components/ui/SlidingToggle";
import { ArrowRight, ResetIcon } from "@/components/icons";
import { DISEASE_IDS, RISK_FACTOR_IDS, RISK_STATES, emptyEvidence, emptyProfile, type DiseaseId, type RiskFactorId, type RiskStateOf } from "@/lib/ids";
import { MODEL, RAW_MODEL } from "@/lib/model";
import { infer } from "@/lib/inference";
import { diseaseName } from "@/lib/glossary";
import { useApp } from "@/store/useApp";
import { LiveResultPanel } from "./LiveResultPanel";

const NOT_SURE = "not-sure";

const FACTOR_EXPLANATIONS: Partial<Record<RiskFactorId, string>> = {
  bmi: "weight (kg) ÷ height² (m²). Under 25 healthy · 25–29.9 overweight · 30+ obese · mainly shifts type 2 diabetes risk.",
};

const RISK_IMPACT_HINTS: Record<RiskFactorId, Record<string, { short: string; diseases?: DiseaseId[] }>> = {
  age: {
    child: { short: "Lower odds for age-related conditions", diseases: ["type-2-diabetes", "pneumonia"] },
    adult: { short: "Balanced risk across conditions" },
    older: { short: "Higher odds for pneumonia and diabetes", diseases: ["pneumonia", "type-2-diabetes"] },
  },
  smoker: {
    yes: { short: "Increases respiratory condition risk", diseases: ["bronchitis", "pneumonia"] },
    no: { short: "Standard respiratory risk" },
  },
  vaccinated: {
    yes: { short: "Reduces flu and COVID-19 likelihood", diseases: ["influenza", "covid-19"] },
    no: { short: "Standard flu and COVID-19 risk" },
  },
  season: {
    winter: { short: "Peak season for flu and respiratory infections", diseases: ["influenza", "common-cold"] },
    spring: { short: "Higher allergy prevalence", diseases: ["allergic-rhinitis"] },
    summer: { short: "Lower respiratory infection rates" },
    autumn: { short: "Seasonal transition period" },
  },
  bmi: {
    healthy: { short: "Standard metabolic risk" },
    overweight: { short: "Slightly elevated diabetes risk", diseases: ["type-2-diabetes"] },
    obese: { short: "Higher diabetes and complication risk", diseases: ["type-2-diabetes", "pneumonia"] },
  },
  family: {
    yes: { short: "Increased diabetes hereditary risk", diseases: ["type-2-diabetes", "migraine"] },
    no: { short: "Standard hereditary risk" },
  },
};

function FactorRow<F extends RiskFactorId>({ factor }: { factor: F }) {
  const value = useApp((s) => s.profile[factor]);
  const profile = useApp((s) => s.profile);
  const method = useApp((s) => s.method);
  const setRisk = useApp((s) => s.setRisk);
  const meta = RAW_MODEL.riskFactors[factor];
  const states: readonly RiskStateOf<F>[] = RISK_STATES[factor];
  const selected = meta.states.find((s) => s.id === value);
  const hint = value ? RISK_IMPACT_HINTS[factor][value] : null;
  const explanation = FACTOR_EXPLANATIONS[factor];

  // Compare the selected profile with the same profile leaving this fact unknown.
  const impact = useMemo(() => {
    if (!value) return null;
    const withoutFact = { ...profile, [factor]: null } as typeof profile;
    const symptoms = emptyEvidence();
    const before = infer(MODEL, { symptoms, profile: withoutFact }, method).posterior;
    const after = infer(MODEL, { symptoms, profile }, method).posterior;
    return DISEASE_IDS.map((disease) => ({
      disease,
      before: before[disease],
      after: after[disease],
      change: after[disease] - before[disease],
    })).sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
  }, [factor, method, profile, value]);

  return (
    <div className="border-b border-line py-5 last:border-b-0">
      <div className="grid gap-3 md:grid-cols-[180px_1fr] md:items-center">
        <div>
          <p className="text-lg font-semibold text-ink">
            {factor === "bmi" ? (
              <span className="inline-block rounded-[6px] bg-[#CFFAFE] px-1.5 py-0.5 text-[#164E63] ring-1 ring-[#67E8F9]">
                {meta.label}
              </span>
            ) : (
              meta.label
            )}
          </p>
          <p className="min-h-6 text-base text-body">{selected ? selected.detail : "Left out of the calculation"}</p>
        </div>
        <SlidingToggle<string>
          fullWidth
          size="sm"
          label={meta.label}
          value={value ?? NOT_SURE}
          onChange={(v) => setRisk(factor, states.find((s) => s === v) ?? null)}
          options={[
            ...meta.states.map((s) => ({ value: s.id, label: s.label, thumb: "#2563EB" })),
            { value: NOT_SURE, label: "Not sure", thumb: "#DCE9FF", activeText: "#0F172A" },
          ]}
        />
        {explanation && (
          <p className="rounded-control border border-[#A5F3FC] bg-[#ECFEFF] px-3 py-2 text-sm text-[#155E75] md:col-start-2">
            <span className="font-semibold text-[#164E63]">BMI:</span> {explanation}
          </p>
        )}
      </div>

      <AnimatePresence mode="wait">
        {hint && impact && (
          <motion.div
            key={value}
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="rounded-control border border-accent/20 bg-accent/5 px-3 py-2.5">
              <div className="flex items-start gap-2">
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-accent" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM8 11a.75.75 0 01-.75-.75v-3.5a.75.75 0 011.5 0v3.5A.75.75 0 018 11zm0-6a.75.75 0 110 1.5.75.75 0 010-1.5z" />
                </svg>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{hint.short}</p>
                  {impact && (
                    <p className="mt-0.5 text-sm text-body">
                      P({diseaseName(impact.disease)}):{" "}
                      <span className="num font-semibold text-ink">{(impact.before * 100).toFixed(1)}%</span>
                      <span aria-hidden="true"> → </span>
                      <span className="num font-semibold text-ink">{(impact.after * 100).toFixed(1)}%</span>.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ProfileStep({ onNext }: { onNext: () => void }) {
  const profile = useApp((s) => s.profile);
  const symptoms = useApp((s) => s.symptoms);
  const method = useApp((s) => s.method);
  const setMethod = useApp((s) => s.setMethod);
  const loadCase = useApp((s) => s.loadCase);
  const known = RISK_FACTOR_IDS.filter((f) => profile[f] !== null).length;
  const evidence = useMemo(() => ({ symptoms, profile }), [symptoms, profile]);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel className="p-6 md:p-8 lg:col-span-7">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Step 1 of 3</p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-display text-3xl font-semibold md:text-4xl">Who is the patient?</h2>
          <Button variant="ghost" size="sm" icon={<ResetIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => loadCase(emptyProfile(), symptoms, 0)}>
            Clear profile
          </Button>
        </div>
        <p className="mt-3 max-w-[62ch] text-base text-body">Six background facts shift the starting odds. Anything you do not know can be left as “Not sure”.</p>
        <p className="mt-2 text-sm text-muted">Unknown facts are skipped by Naive Bayes and summed out by the Bayesian network.</p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-base font-semibold text-ink">
            <span className="num">{known}</span> of 6 facts set
          </p>
        </div>
        <div>
          {RISK_FACTOR_IDS.map((f) => (
            <FactorRow key={f} factor={f} />
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <Button size="lg" icon={<ArrowRight size={22} />} onClick={onNext}>
            Continue to symptoms
          </Button>
        </div>
      </Panel>

      <aside className="lg:col-span-5" aria-label="Live result">
        <LiveResultPanel
          evidence={evidence}
          method={method}
          onMethodChange={setMethod}
          className="lg:sticky lg:top-28"
          note="No symptoms yet, so these are the profile-adjusted priors."
        />
      </aside>
    </div>
  );
}
