"use client";

import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { SymptomHint } from "@/components/hint/TermHint";
import { ArrowLeft, ArrowRight, ResetIcon, SearchIcon, SystemIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { SYSTEM_COLORS } from "@/lib/colors";
import { GLOSSARY, SYMPTOMS_BY_SYSTEM, symptomName } from "@/lib/glossary";
import { BODY_SYSTEM_IDS, type BodySystemId } from "@/lib/ids";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/useApp";
import { LiveResultPanel } from "./LiveResultPanel";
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
          placeholder="Search 21 symptoms, e.g. “thirst” or “cough”"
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
  const setSymptom = useApp((s) => s.setSymptom);
  const resetSymptoms = useApp((s) => s.resetSymptoms);
  const region = useApp((s) => s.region);
  const setRegion = useApp((s) => s.setRegion);
  const method = useApp((s) => s.method);
  const setMethod = useApp((s) => s.setMethod);
  const setStep = useApp((s) => s.setStep);
  const [query, setQuery] = useState("");

  const evidence = useMemo(() => ({ symptoms, profile }), [symptoms, profile]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BODY_SYSTEM_IDS.map((sys) => ({
      sys,
      items: SYMPTOMS_BY_SYSTEM[sys].filter(
        (s) =>
          !q ||
          symptomName(s).toLowerCase().includes(q) ||
          GLOSSARY.symptoms[s].definition.toLowerCase().includes(q) ||
          GLOSSARY.systems[sys].label.toLowerCase().includes(q),
      ),
    })).filter((g) => g.items.length > 0 && (!region || g.sys === region || q.length > 0));
  }, [query, region]);

  const chips: Array<{ id: BodySystemId | null; label: string }> = [
    { id: null, label: "All categories" },
    ...BODY_SYSTEM_IDS.map((id) => ({ id, label: GLOSSARY.systems[id].label })),
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <Panel id="diagnosis-symptoms" variant="solid" className="scroll-mt-28 p-5 md:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-accent-ink">Step 2 of 3</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-ink md:text-4xl">What does the patient feel?</h2>
          <p className="mt-2 text-base text-body">
            Review each body category below and mark symptoms as <strong className="font-semibold text-ink">Present</strong> or{" "}
            <strong className="font-semibold text-ink">Absent</strong>. Leave anything you are unsure about on{" "}
            <strong className="font-semibold text-ink">Unknown</strong>.
          </p>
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
                    active ? "border-accent bg-accent text-white" : "border-line-strong bg-white text-ink hover:bg-accent-soft",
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
          <Panel variant="solid" className="p-6 text-base text-ink">
            No symptom matches “{query}”. Try a shorter word.
          </Panel>
        )}

        <div className="space-y-4">
          {groups.map(({ sys, items }, gi) => {
            const answeredCount = items.filter((id) => symptoms[id] !== "unknown").length;
            return (
              <motion.div
                key={sys}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...tokens.soft, delay: gi * 0.03 }}
              >
                <Panel variant="solid" className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
                    <div className="flex items-center gap-3.5">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
                        style={{ backgroundColor: SYSTEM_COLORS[sys] }}
                        aria-hidden="true"
                      >
                        <SystemIcon system={sys} size={22} />
                      </span>
                      <div>
                        <h3 className="font-display text-xl font-semibold text-ink md:text-2xl">{GLOSSARY.systems[sys].label}</h3>
                        <p className="text-sm text-body">{GLOSSARY.systems[sys].blurb}</p>
                      </div>
                    </div>
                    <span className="num rounded-full bg-mist px-3 py-1 text-xs font-semibold text-accent-ink">
                      {answeredCount} / {items.length} answered
                    </span>
                  </div>

                  <ul className="divide-y divide-line">
                    {items.map((id) => (
                      <li key={id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-semibold text-ink">
                            <SymptomHint id={id} />
                          </p>
                          <p className="mt-0.5 text-sm leading-5 text-body">{GLOSSARY.symptoms[id].definition}</p>
                        </div>
                        <div className="shrink-0">
                          <SymptomToggle name={symptomName(id)} value={symptoms[id]} onChange={(v) => setSymptom(id, v)} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </motion.div>
            );
          })}
        </div>
      </div>

      <aside className="lg:col-span-4" aria-label="Live result">
        <LiveResultPanel
          evidence={evidence}
          method={method}
          onMethodChange={setMethod}
          className="lg:sticky lg:top-28"
          actions={
            <div className="flex flex-col gap-2">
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
          }
        />
      </aside>
    </div>
  );
}
