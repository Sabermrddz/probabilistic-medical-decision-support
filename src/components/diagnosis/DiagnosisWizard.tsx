"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { ArrowLeft, CheckIcon, ResetIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { emptyProfile } from "@/lib/ids";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { useApp, type WizardStep } from "@/store/useApp";
import { ProfileStep } from "./ProfileStep";
import { ResultsDashboard } from "./ResultsDashboard";
import { SymptomStep } from "./SymptomStep";

const STEPS = [
  { title: "Profile", hint: "Who the patient is" },
  { title: "Symptoms", hint: "What they feel" },
  { title: "Results", hint: "What it points to" },
] as const;

function Stepper({ step, onStep }: { step: WizardStep; onStep: (s: WizardStep) => void }) {
  return (
    <nav aria-label="Progress" className="rounded-panel border border-line bg-white/90 px-4 py-4 shadow-card backdrop-blur-md md:px-8">
      <ol className="relative grid grid-cols-3">
        <span aria-hidden="true" className="absolute left-[16.6%] right-[16.6%] top-5 h-1 rounded-full bg-[#DCE9FF]" />
        <motion.span aria-hidden="true" className="absolute left-[16.6%] top-5 h-1 origin-left rounded-full bg-accent" style={{ width: "66.8%" }} initial={false} animate={{ scaleX: step / 2 }} transition={tokens.soft} />
        {STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s.title} className="relative flex justify-center">
              <button
                type="button"
                onClick={() => onStep(i as WizardStep)}
                aria-current={active ? "step" : undefined}
                className="group flex flex-col items-center gap-1.5 rounded-control px-3 py-1 outline-none focus-visible:outline-[3px] focus-visible:outline-accent/60"
              >
                <span className="relative grid h-10 w-10 place-items-center">
                  {active && <motion.span layoutId="step-ring" transition={tokens.snappy} className="absolute -inset-1.5 rounded-full border-2 border-accent" />}
                  <span className={cn("grid h-10 w-10 place-items-center rounded-full border-2 font-mono text-base font-bold transition-colors", done || active ? "border-accent bg-accent text-white" : "border-line-strong bg-white text-body group-hover:bg-accent-soft")}>
                    {done ? <CheckIcon size={20} /> : i + 1}
                  </span>
                </span>
                <span className="text-base font-semibold text-ink">{s.title}</span>
                <span className="hidden text-sm text-body sm:block">{s.hint}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function DiagnosisWizard() {
  const step = useApp((s) => s.step);
  const setStep = useApp((s) => s.setStep);
  const symptoms = useApp((s) => s.symptoms);
  const profile = useApp((s) => s.profile);
  const order = useApp((s) => s.order);
  const method = useApp((s) => s.method);
  const setMethod = useApp((s) => s.setMethod);
  const setSymptom = useApp((s) => s.setSymptom);
  const loadCase = useApp((s) => s.loadCase);
  const evidence = useMemo(() => ({ symptoms, profile }), [symptoms, profile]);

  return (
    <div className="space-y-5">
      <Stepper step={step} onStep={setStep} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -28 }}
          transition={tokens.soft}
          onAnimationComplete={() => {
            const targetId = step === 1 ? "diagnosis-symptoms" : step === 2 ? "diagnosis-most-likely" : null;
            if (targetId) document.getElementById(targetId)?.scrollIntoView({ behavior: "auto", block: "start" });
          }}
        >
          {step === 0 && <ProfileStep onNext={() => setStep(1)} />}
          {step === 1 && <SymptomStep />}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" icon={<ArrowLeft size={18} />} iconPosition="left" magnetic={false} onClick={() => setStep(1)}>
                  Edit symptoms
                </Button>
                <Button variant="secondary" size="sm" magnetic={false} onClick={() => setStep(0)}>
                  Edit profile
                </Button>
                <Button variant="ghost" size="sm" icon={<ResetIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => loadCase(emptyProfile(), {}, 0)}>
                  Start over
                </Button>
              </div>
              <ResultsDashboard evidence={evidence} order={order} method={method} onMethodChange={setMethod} onAnswer={setSymptom} slug="diagnosis" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
