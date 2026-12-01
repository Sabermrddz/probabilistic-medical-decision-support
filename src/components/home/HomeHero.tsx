"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { LinkButton } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { motion as tokens } from "@/lib/tokens";
import { useApp } from "@/store/useApp";
import { HeroStage } from "./HeroStage";

const CASES = [
  { id: "mild", label: "Mild" },
  { id: "classic", label: "Classic" },
  { id: "ambiguous", label: "Ambiguous" },
] as const;

const STATS = [
  { value: "21", label: "symptoms" },
  { value: "11", label: "conditions" },
  { value: "2", label: "methods" },
] as const;

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } } };
const item: Variants = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: tokens.soft } };
const stage: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: tokens.soft } };

export function HomeHero() {
  const ready = useApp((s) => s.welcomeDone);
  const setStep = useApp((s) => s.setStep);
  return (
    <motion.div variants={container} initial="hidden" animate={ready ? "show" : "hidden"}>
      <Panel className="overflow-hidden p-0">
        <div className="grid lg:grid-cols-[minmax(0,420px)_1fr]">
          <div className="flex flex-col p-7 md:p-10 lg:pr-8">
            <motion.p variants={item} className="inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-4 py-1.5 text-sm font-semibold text-accent-ink ring-1 ring-line-strong">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              Bayesian decision support
            </motion.p>
            <motion.h1 variants={item} className="mt-4 text-[clamp(2.4rem,4.4vw,3.7rem)] font-semibold leading-[1.03]">
              Symptoms in. <span className="text-accent">Probabilities out.</span>
            </motion.h1>
            <motion.p variants={item} className="mt-4 max-w-[38ch] text-lg text-ink">
              Ten conditions ranked by two models, with every number traceable.
            </motion.p>
            <motion.div variants={item} className="mt-7 flex flex-wrap items-center gap-3">
              <LinkButton href="/diagnosis" size="lg" icon={<span aria-hidden="true">→</span>} onClick={() => setStep(0)}>
                Start diagnosis
              </LinkButton>
              <LinkButton href="/methods" size="lg" variant="secondary">
                How it works
              </LinkButton>
            </motion.div>

            <motion.dl variants={item} className="mt-8 grid max-w-sm grid-cols-3 gap-3 border-t border-line pt-5">
              {STATS.map((s) => (
                <div key={s.label}>
                  <dd className="num text-2xl font-bold text-ink">{s.value}</dd>
                  <dt className="text-sm text-body">{s.label}</dt>
                </div>
              ))}
            </motion.dl>

            <motion.div variants={item} className="mt-auto pt-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Try a case</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {CASES.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/patients#${c.id}`}
                      className="inline-flex rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-sm font-semibold text-ink outline-none transition-colors hover:bg-accent-soft focus-visible:outline-[3px] focus-visible:outline-accent/60"
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>

          <motion.div
            variants={stage}
            className="relative min-h-[440px] border-t border-line lg:min-h-[620px] lg:border-l lg:border-t-0"
          >
            <HeroStage />
          </motion.div>
        </div>
      </Panel>
    </motion.div>
  );
}
