"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { PosteriorBars } from "@/components/charts/PosteriorBars";
import { SymptomHint } from "@/components/hint/TermHint";
import { ArrowLeft, ArrowRight, ResetIcon, SearchIcon, SystemIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SYSTEM_COLORS } from "@/lib/colors";
import { GLOSSARY, SYMPTOMS_BY_SYSTEM, symptomName } from "@/lib/glossary";
import { useInference } from "@/lib/hooks";
import { BODY_SYSTEM_IDS, SYMPTOM_IDS, type BodySystemId } from "@/lib/ids";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/useApp";
import { MethodToggle } from "./MethodToggle";
import { SymptomToggle } from "./SymptomToggle";

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  return (
    <label className="relative block">
      <span className="sr-only">Search symptoms</span>
      <motion.div
        className="relative flex items-center gap-3 overflow-hidden rounded-control border bg-white px-4"
        animate={{ borderColor: focused ? "#2563EB" : "#BBD7FF", boxShadow: focused ? "0 0 0 4px rgba(37,99,235,.18)" : "0 0 0 0 rgba(37,99,235,0)" }}
        transition={tokens.snappy}
      >
        <motion.span animate={{ scale: focused ? 1.12 : 1, color: focused ? "#2563EB" : "#475569" }} transition={tokens.snappy} className="grid">
          <SearchIcon size={22} />
        </motion.span>
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search 21 symptoms, e.g. “thirst”"
          className="h-12 w-full bg-transparent text-base text-ink outline-none placeholder:text-muted"
        />
        <motion.span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent" initial={false} animate={{ scaleX: focused ? 1 : 0 }} transition={tokens.snappy} />
      </motion.div>
    </label>
  );
}

export function SymptomStep() {
  const symptoms = useApp((s) => s.symptoms);
  const profile = useApp((s) => s.profile);
  const order = useApp((s) => s.order);
  const setSymptom = useApp((s) => s.setSymptom);
  const resetSymptoms = useApp((s) => s.resetSymptoms);
  const region = useApp((s) => s.region);
  const setRegion = useApp((s) => s.setRegion);
  const method = useApp((s) => s.method);
  const setMethod = useApp((s) => s.setMethod);
  const setStep = useApp((s) => s.setStep);
  const [query, setQuery] = useState("");

  const evidence = useMemo(() => ({ symptoms, profile }), [symptoms, profile]);
  const result = useInference(evidence, method);
  const answered = SYMPTOM_IDS.filter((s) => symptoms[s] !== "unknown").length;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BODY_SYSTEM_IDS.map((sys) => ({
      sys,
      items: SYMPTOMS_BY_SYSTEM[sys].filter((s) => !q || symptomName(s).toLowerCase().includes(q) || GLOSSARY.systems[sys].label.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0 && (!region || g.sys === region || q.length > 0));
  }, [query, region]);

  const chips: Array<{ id: BodySystemId | null; label: string }> = [{ id: null, label: "All" }, ...BODY_SYSTEM_IDS.map((id) => ({ id, label: GLOSSARY.systems[id].label }))];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-8">
        <Panel className="p-5 md:p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Step 2 of 3</p>
          <h2 className="mt-1 font-display text-3xl font-semibold md:text-4xl">What does the patient feel?</h2>
          <p className="mt-2 text-base text-body">Mark each symptom Present or Absent. Leave it on Unknown and it changes nothing.</p>
          <div className="mt-5">
            <SearchBox value={query} onChange={setQuery} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by body system">
            {chips.map((c) => {
              const active = region === c.id;
              return (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRegion(c.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/60",
                    active ? "border-accent bg-accent text-white" : "border-line-strong bg-white text-body hover:bg-accent-soft",
                  )}
                >
                  {c.id && <SystemIcon system={c.id} size={18} />}
                  {c.label}
                </button>
              );
            })}
          </div>
        </Panel>

        {groups.length === 0 && (
          <Panel variant="solid" className="p-6 text-base text-body">
            No symptom matches “{query}”. Try a shorter word.
          </Panel>
        )}

        <div className="grid gap-5 md:grid-cols-2">
          {groups.map(({ sys, items }, gi) => (
            <motion.div key={sys} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...tokens.soft, delay: gi * 0.04 }} className={cn(items.length >= 4 ? "" : "")}>
              <Panel className="h-full p-5">
                <div className="flex items-center gap-3 border-b border-line pb-3">
                  <span className="grid h-11 w-11 place-items-center rounded-full text-white" style={{ backgroundColor: SYSTEM_COLORS[sys] }}>
                    <SystemIcon system={sys} size={24} />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-ink">{GLOSSARY.systems[sys].label}</h3>
                    <p className="text-sm text-body">{GLOSSARY.systems[sys].blurb}</p>
                  </div>
                </div>
                <ul className="divide-y divide-line">
                  {items.map((id) => (
                    <li key={id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                      <span className="text-base font-semibold text-ink">
                        <SymptomHint id={id} />
                      </span>
                      <SymptomToggle name={symptomName(id)} value={symptoms[id]} onChange={(v) => setSymptom(id, v)} />
                    </li>
                  ))}
                </ul>
              </Panel>
            </motion.div>
          ))}
        </div>
      </div>

      <aside className="lg:col-span-4" aria-label="Live result">
        <Panel className="p-5 md:p-6 lg:sticky lg:top-28">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-2xl font-semibold text-ink">Live result</h3>
            <p className="text-sm text-body">
              <span className="num font-semibold text-ink">{answered}</span> answered · <span className="num">{SYMPTOM_IDS.length - answered}</span> unknown
            </p>
          </div>
          <div className="mt-3">
            <MethodToggle size="sm" value={method} onChange={setMethod} />
          </div>
          <PosteriorBars ranking={result.ranking} limit={5} prior={result.adjustedPrior} className="mt-5" label="Top five conditions" />
          <div className="mt-6 flex flex-col gap-2">
            <Button size="lg" icon={<ArrowRight size={22} />} onClick={() => setStep(2)}>
              See full results
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" icon={<ArrowLeft size={18} />} iconPosition="left" magnetic={false} onClick={() => setStep(0)} className="flex-1">
                Profile
              </Button>
              <Button variant="secondary" size="sm" icon={<ResetIcon size={18} />} iconPosition="left" magnetic={false} onClick={resetSymptoms} className="flex-1">
                Clear
              </Button>
            </div>
          </div>
        </Panel>
      </aside>
    </div>
  );
}
