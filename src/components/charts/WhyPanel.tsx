"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName } from "@/lib/glossary";
import { describeContribution, type Contribution, type InferenceResult } from "@/lib/inference";
import type { DiseaseId } from "@/lib/ids";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";

function Row({ c, color, max }: { c: Contribution; color: string; max: number }) {
  const w = describeContribution(c);
  const width = Math.min(100, (Math.abs(c.logOdds) / max) * 100);
  const up = c.logOdds >= 0;
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-base font-semibold text-ink">
          <SymptomHint id={c.symptom} />
          <span className="ml-1.5 text-sm font-medium text-body">{c.state === "present" ? "present" : "absent"}</span>
        </span>
        <span className="num text-sm font-semibold text-ink">
          {w.direction === "up" ? "▲ " : w.direction === "down" ? "▼ " : "• "}
          {w.effect}
        </span>
      </div>
      <div className="relative mt-1.5 grid h-4 grid-cols-2 overflow-hidden rounded-full bg-[#E3EEFF]" role="img" aria-label={`log-odds ${c.logOdds.toFixed(2)}`}>
        <div className="relative flex justify-end">
          {!up && (
            <motion.div
              className="h-full rounded-l-full"
              style={{ background: "repeating-linear-gradient(135deg,#64748B 0 6px,#94A3B8 6px 12px)" }}
              initial={false}
              animate={{ width: `${width}%` }}
              transition={tokens.bars}
            />
          )}
        </div>
        <div className="relative flex justify-start border-l-2 border-ink">
          {up && <motion.div className="h-full rounded-r-full" style={{ backgroundColor: color }} initial={false} animate={{ width: `${width}%` }} transition={tokens.bars} />}
        </div>
      </div>
    </li>
  );
}

/** "Why this result?": per-symptom weight of evidence for one condition, in plain words. */
export function WhyPanel({ result }: { result: InferenceResult }) {
  const [picked, setPicked] = useState<DiseaseId | null>(null);
  const top5 = result.top5.map((r) => r.id);
  const focus = picked && top5.includes(picked) ? picked : top5[0];
  const color = DISEASE_COLORS[focus].base;
  const rows = [...result.contributions[focus]].sort((a, b) => b.logOdds - a.logOdds);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.logOdds)));
  const prior = result.adjustedPrior[focus];
  const post = result.posterior[focus];

  return (
    <div>
      <div role="radiogroup" aria-label="Condition to explain" className="mb-4 flex flex-wrap gap-2">
        {top5.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === focus}
            onClick={() => setPicked(id)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/60",
              id === focus ? "border-ink bg-white text-ink shadow-card" : "border-line-strong bg-white/70 text-body hover:bg-accent-soft",
            )}
          >
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: DISEASE_COLORS[id].base }} aria-hidden="true" />
            {diseaseName(id)}
          </button>
        ))}
      </div>

      <p className="text-base text-ink">
        For <DiseaseHint id={focus} />, the starting chance was <span className="num font-semibold">{(prior * 100).toFixed(1)}%</span> and it ended at{" "}
        <span className="num font-semibold">{(post * 100).toFixed(1)}%</span>.
      </p>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-card bg-mist p-4 text-base text-body">Mark a few symptoms as present or absent and each one will appear here with its push on the result.</p>
      ) : (
        <>
          <div className="mt-3 flex justify-between text-sm font-semibold text-body">
            <span>◀ pushes it down</span>
            <span>pushes it up ▶</span>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((c) => (
              <Row key={c.symptom} c={c} color={color} max={max} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
