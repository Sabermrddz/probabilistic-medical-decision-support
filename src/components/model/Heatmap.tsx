"use client";

import { useState } from "react";
import { DiseaseHint, PriorHint, SymptomHint } from "@/components/hint/TermHint";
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
      <div className="scroll-thin overflow-x-auto rounded-card border border-line bg-white" role="region" aria-label="Likelihood heatmap">
        <table className="w-full min-w-[860px] table-fixed border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="w-[14%] border-b border-r border-line bg-white px-2 py-3 text-left text-xs font-bold text-ink md:px-3 md:text-sm">Symptom ↓ · Condition →</th>
              {DISEASE_IDS.map((d) => (
                <th key={d} className={cn("relative border-b border-line bg-white px-0.5 pb-2 pt-0 text-center text-[11px] font-bold leading-tight text-ink transition-all md:px-1 md:text-xs", active?.d === d && "z-20 bg-accent-soft ring-2 ring-inset ring-accent shadow-[0_-6px_16px_-8px_rgba(37,99,235,.7)]")}>
                  <span className="mb-2 block h-1.5 rounded-b-full" style={{ backgroundColor: DISEASE_COLORS[d].base }} aria-hidden="true" />
                  <DiseaseHint id={d} />
                </th>
              ))}
            </tr>
            <tr>
              <th className="w-[14%] border-b border-r border-[#FECACA] bg-[#FEF2F2] px-2 py-2 text-left text-xs font-bold text-[#991B1B] md:px-3 md:text-sm">
                <PriorHint className="font-bold text-[#991B1B]">Prior</PriorHint> P(D)
              </th>
              {DISEASE_IDS.map((d) => (
                <td key={d} className={cn("border-b border-[#FECACA] bg-[#FEF2F2] px-2 py-2 text-center transition-all", active?.d === d && "z-20 bg-accent-soft ring-2 ring-inset ring-accent")}>
                  <span className="num text-sm font-bold text-[#991B1B]">{RAW_MODEL.priors[d].value.toFixed(3)}</span>
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {BODY_SYSTEM_IDS.flatMap((sys) => [
              <tr key={`h-${sys}`}>
                <th colSpan={DISEASE_IDS.length + 1} scope="colgroup" className="border-b border-line bg-[#EEF4FF] px-3 py-1.5 text-left text-sm font-bold text-ink">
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
                  <th scope="row" className={cn("relative w-[14%] border-b border-r border-line bg-white px-2 py-1 text-left text-xs font-semibold leading-tight text-ink transition-all md:px-3 md:text-sm", active?.s === s && "z-20 bg-accent-soft ring-2 ring-inset ring-accent shadow-[6px_0_16px_-10px_rgba(37,99,235,.75)]")}>
                    <SymptomHint id={s} />
                  </th>
                  {DISEASE_IDS.map((d) => {
                    const v = RAW_MODEL.likelihoods[d][s].value;
                    const on = active?.d === d && active.s === s;
                    const inRow = active?.s === s;
                    const inColumn = active?.d === d;
                    return (
                      <td key={d} className={cn("border-b border-r border-line/60 p-0 transition-all last:border-r-0", (inRow || inColumn) && "relative ring-1 ring-inset ring-accent/70", inRow && inColumn && "ring-accent")}>
                        <button
                          type="button"
                          onMouseEnter={() => setActive({ d, s })}
                          onFocus={() => setActive({ d, s })}
                          onClick={() => setActive({ d, s })}
                          aria-label={`${symptomName(s)} given ${diseaseName(d)}: ${v.toFixed(2)}`}
                          className={cn("num block h-8 w-full text-xs font-bold outline-none transition-all md:text-sm", (inRow || inColumn) && "brightness-[1.04] saturate-[1.08]", on && "relative z-30 h-10 scale-[1.12] rounded-[8px] ring-4 ring-white shadow-[0_8px_18px_-6px_rgba(15,23,42,.65),0_0_0_2px_rgba(15,23,42,.9)]")}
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
            <div className="rounded-[12px] border-2 border-accent/30 bg-accent-soft px-4 py-2.5 shadow-[0_8px_18px_-14px_rgba(37,99,235,.8)]">
              <p className="text-base font-semibold text-ink">
                P(<SymptomHint id={active.s} /> | <DiseaseHint id={active.d} />) = <span className="num">{cell.value.toFixed(2)}</span>
              </p>
              <SourceLine source={cell.source} isAssumed={cell.isAssumed} />
            </div>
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
