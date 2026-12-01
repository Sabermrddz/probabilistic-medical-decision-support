"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { GridIcon, NodesIcon, QuestionIcon } from "@/components/icons";
import { LinkButton } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { motion as tokens } from "@/lib/tokens";
import { useApp } from "@/store/useApp";
import { HeroStage } from "./HeroStage";

const FEATURES = [
  { icon: NodesIcon, title: "Two methods, one screen", text: "Naive Bayes and a Bayesian network side by side, with a column showing exactly where they differ." },
  { icon: GridIcon, title: "Every operation shown", text: "A collapsible math breakdown lists each multiplication and matches the engine to the last digit." },
  { icon: QuestionIcon, title: "Hover any term", text: "Plain-language cards explain all 21 symptoms and 11 conditions, right where you read them." },
] as const;

const CASES = [
  { id: "mild", label: "Mild", note: "cold-like" },
  { id: "classic", label: "Classic", note: "textbook flu" },
  { id: "ambiguous", label: "Ambiguous", note: "chest symptoms" },
] as const;

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } } };
const item: Variants = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: tokens.soft } };

export function HomeHero() {
  const ready = useApp((s) => s.welcomeDone);
  const setStep = useApp((s) => s.setStep);
  return (
    <div className="space-y-5">
      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        <motion.div className="lg:col-span-5" variants={container} initial="hidden" animate={ready ? "show" : "hidden"}>
          <Panel className="flex h-full flex-col p-7 md:p-10">
            <motion.p variants={item} className="inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-4 py-1.5 text-sm font-semibold text-accent-ink ring-1 ring-line-strong">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              Bayesian decision support
            </motion.p>
            <motion.h1 variants={item} className="mt-5 text-[clamp(2.6rem,5.2vw,4.4rem)] font-semibold leading-[1.02]">
              Symptoms in. Probabilities out. <span className="text-accent">Every step shown.</span>
            </motion.h1>
            <motion.p variants={item} className="mt-5 max-w-[46ch] text-lg text-ink">
              MediBayes ranks ten common conditions from symptoms and risk factors, using Naive Bayes and a Bayesian network side by side.
            </motion.p>
            <motion.div variants={item} className="mt-7 flex flex-wrap items-center gap-3">
              <LinkButton href="/diagnosis" size="lg" icon={<span aria-hidden="true">→</span>} onClick={() => setStep(0)}>
                Start diagnosis
              </LinkButton>
              <LinkButton href="/methods" size="lg" variant="secondary">
                How it works
              </LinkButton>
            </motion.div>

            <motion.ul variants={container} className="mt-9 space-y-5 border-l-2 border-line-strong pl-5">
              {FEATURES.map((f, i) => (
                <motion.li key={f.title} variants={item} className="relative">
                  <span className="absolute -left-[37px] top-0.5 grid h-8 w-8 place-items-center rounded-full border-2 border-line-strong bg-white text-accent">
                    <f.icon size={18} />
                  </span>
                  <p className="text-base font-bold text-ink">
                    <span className="num mr-2 text-accent-ink">0{i + 1}</span>
                    {f.title}
                  </p>
                  <p className="mt-0.5 text-base text-body">{f.text}</p>
                </motion.li>
              ))}
            </motion.ul>
          </Panel>
        </motion.div>

        <motion.div className="lg:col-span-7" initial={{ opacity: 0, scale: 0.97 }} animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97 }} transition={tokens.soft}>
          <Panel className="h-full bg-white/60 p-4 md:p-5">
            <HeroStage />
          </Panel>
        </motion.div>
      </div>

      <Panel className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5 md:px-8">
        <p className="font-display text-xl font-semibold text-ink">Start from a case</p>
        <ul className="flex flex-wrap gap-2">
          {CASES.map((c) => (
            <li key={c.id}>
              <Link
                href={`/patients#${c.id}`}
                className="flex items-center gap-2 rounded-full border border-line-strong bg-white px-4 py-2 text-base font-semibold text-ink outline-none transition-colors hover:bg-accent-soft focus-visible:outline-[3px] focus-visible:outline-accent/60"
              >
                {c.label}
                <span className="text-sm font-normal text-body">{c.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
