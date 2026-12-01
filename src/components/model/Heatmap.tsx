"use client";

import { useState } from "react";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { SystemIcon } from "@/components/icons";
import { DISEASE_COLORS, SYSTEM_COLORS, heatColor, heatTextColor } from "@/lib/colors";
import { GLOSSARY, SYMPTOMS_BY_SYSTEM, diseaseName, symptomName } from "@/lib/glossary";
import { BODY_SYSTEM_IDS, DISEASE_IDS, type DiseaseId, type SymptomId } from "@/lib/ids";
import { RAW_MODEL } from "@/lib/model";
import { cn } from "@/lib/utils";

interface Active {
  d: DiseaseId;
  s: SymptomId;
}

function SourceLine({ source, isAssumed }: { source: string; isAssumed: boolean }) {
  const src = RAW_MODEL.sources[source];
  return (
    <span className="text-sm text-body">
      Source: {src ? `${src.publisher}, ${src.label}` : source} · {isAssumed ? "working estimate" : "rounded from a published range"}
    </span>
  );
}

/** P(symptom | disease) heatmap: white to deep blue, values printed in every cell. */
export function Heatmap() {
  const [active, setActive] = useState<Active | null>(null);
  const cell = active ? RAW_MODEL.likelihoods[active.d][active.s] : null;

  return (
    <div>
      <div className="scroll-thin max-h-[680px] overflow-auto rounded-card border border-line bg-white" tabIndex={0} role="region" aria-label="Likelihood heatmap, scrollable">
        <table className="border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="sticky left-0 top-0 z-30 min-w-[200px] border-b border-r border-line bg-white px-3 py-3 text-left text-sm font-bold text-ink">Symptom ↓ · Condition →</th>
              {DISEASE_IDS.map((d) => (
                <th key={d} className={cn("sticky top-0 z-20 min-w-[96px] border-b border-line bg-white px-2 pb-2 pt-0 text-center text-sm font-bold text-ink", active?.d === d && "bg-accent-soft")}>
                  <span className="mb-2 block h-1.5 rounded-b-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" />
                  <DiseaseHint id={d} />
                </th>
              ))}
            </tr>
            <tr>
              <th className="sticky left-0 z-20 border-b border-r border-line bg-[#F3F8FF] px-3 py-2 text-left text-sm font-bold text-ink">Prior P(D)</th>
              {DISEASE_IDS.map((d) => (
                <td key={d} className="border-b border-line bg-[#F3F8FF] px-2 py-2 text-center">
                  <span className="num text-sm font-bold text-ink">{RAW_MODEL.priors[d].value.toFixed(3)}</span>
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {BODY_SYSTEM_IDS.flatMap((sys) => [
              <tr key={`h-${sys}`}>
                <th colSpan={DISEASE_IDS.length + 1} scope="colgroup" className="sticky left-0 border-b border-line bg-[#EEF4FF] px-3 py-2 text-left text-sm font-bold text-ink">
                  <span className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full text-white" style={{ backgroundColor: SYSTEM_COLORS[sys] }}>
                      <SystemIcon system={sys} size={14} />
                    </span>
                    {GLOSSARY.systems[sys].label}
                  </span>
                </th>
              </tr>,
              ...SYMPTOMS_BY_SYSTEM[sys].map((s) => (
                <tr key={s}>
                  <th scope="row" className={cn("sticky left-0 z-10 border-b border-r border-line bg-white px-3 py-1.5 text-left text-base font-semibold text-ink", active?.s === s && "bg-accent-soft")}>
                    <SymptomHint id={s} />
                  </th>
                  {DISEASE_IDS.map((d) => {
                    const v = RAW_MODEL.likelihoods[d][s].value;
                    const on = active?.d === d && active.s === s;
                    return (
                      <td key={d} className="border-b border-line/60 p-0">
                        <button
                          type="button"
                          onMouseEnter={() => setActive({ d, s })}
                          onFocus={() => setActive({ d, s })}
                          onClick={() => setActive({ d, s })}
                          aria-label={`${symptomName(s)} given ${diseaseName(d)}: ${v.toFixed(2)}`}
                          className={cn("num block h-10 w-full text-sm font-bold outline-none transition-[box-shadow] focus-visible:z-10 focus-visible:ring-4 focus-visible:ring-accent/70", on && "relative z-10 ring-[3px] ring-ink")}
                          style={{ backgroundColor: heatColor(v), color: heatTextColor(v) }}
                        >
                          {v.toFixed(2)}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <div className="min-h-[52px]" aria-live="polite">
          {active && cell ? (
            <>
              <p className="text-base font-semibold text-ink">
                P(<SymptomHint id={active.s} /> | <DiseaseHint id={active.d} />) = <span className="num">{cell.value.toFixed(2)}</span>
              </p>
              <SourceLine source={cell.source} isAssumed={cell.isAssumed} />
            </>
          ) : (
            <p className="text-base text-body">Hover or focus a cell to see its value and where it comes from.</p>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm font-semibold text-ink" aria-label="Color scale from 0 to 1">
          <span className="num">0</span>
          <span className="h-3.5 w-48 rounded-full border border-line" style={{ background: `linear-gradient(90deg, ${[0, 0.3, 0.55, 0.8, 1].map((v) => heatColor(v)).join(", ")})` }} aria-hidden="true" />
          <span className="num">1</span>
        </div>
      </div>
    </div>
  );
}
