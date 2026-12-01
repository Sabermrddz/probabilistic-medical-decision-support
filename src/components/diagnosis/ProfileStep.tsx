"use client";

import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SlidingToggle } from "@/components/ui/SlidingToggle";
import { ArrowRight, ResetIcon } from "@/components/icons";
import { RISK_FACTOR_IDS, RISK_STATES, emptyProfile, type RiskFactorId, type RiskStateOf } from "@/lib/ids";
import { RAW_MODEL } from "@/lib/model";
import { useApp } from "@/store/useApp";

const NOT_SURE = "not-sure";

function FactorRow<F extends RiskFactorId>({ factor }: { factor: F }) {
  const value = useApp((s) => s.profile[factor]);
  const setRisk = useApp((s) => s.setRisk);
  const meta = RAW_MODEL.riskFactors[factor];
  const states: readonly RiskStateOf<F>[] = RISK_STATES[factor];
  const selected = meta.states.find((s) => s.id === value);

  return (
    <div className="grid gap-3 border-b border-line py-5 last:border-b-0 md:grid-cols-[200px_1fr] md:items-center">
      <div>
        <p className="text-lg font-semibold text-ink">{meta.label}</p>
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
    </div>
  );
}

export function ProfileStep({ onNext }: { onNext: () => void }) {
  const profile = useApp((s) => s.profile);
  const loadCase = useApp((s) => s.loadCase);
  const symptoms = useApp((s) => s.symptoms);
  const known = RISK_FACTOR_IDS.filter((f) => profile[f] !== null).length;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <Panel className="p-6 md:p-8 lg:col-span-5">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Step 1 of 3</p>
        <h2 className="mt-1 font-display text-3xl font-semibold md:text-4xl">Who is the patient?</h2>
        <p className="mt-4 text-lg text-ink">Six background facts shift the starting odds before any symptom is considered. Anything you do not know can be left as “Not sure”.</p>
        <dl className="mt-6 space-y-4">
          <div className="rounded-card border border-line bg-white p-4">
            <dt className="text-base font-bold text-ink">In Naive Bayes</dt>
            <dd className="mt-1 text-base text-body">Each known fact multiplies the prior of every condition. Unknown facts are skipped.</dd>
          </div>
          <div className="rounded-card border border-line bg-white p-4">
            <dt className="text-base font-bold text-ink">In the Bayesian network</dt>
            <dd className="mt-1 text-base text-body">The facts are parents of Disease. Some pairs interact, and unknown facts are summed out over the population.</dd>
          </div>
        </dl>
      </Panel>

      <Panel className="p-6 md:p-8 lg:col-span-7">
        <div className="flex items-center justify-between gap-3">
          <p className="text-base font-semibold text-ink">
            <span className="num">{known}</span> of 6 facts set
          </p>
          <Button variant="ghost" size="sm" icon={<ResetIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => loadCase(emptyProfile(), symptoms, 0)}>
            Clear profile
          </Button>
        </div>
        <div className="mt-1">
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
    </div>
  );
}
