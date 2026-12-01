"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { DiseaseHint } from "@/components/hint/TermHint";
import { Button } from "@/components/ui/Button";
import { DISEASE_COLORS } from "@/lib/colors";
import { diseaseName } from "@/lib/glossary";
import { signedPp } from "@/lib/format";
import type { ComparisonRow } from "@/lib/inference";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";

function Bar({ p, max, color, hatch }: { p: number; max: number; color: string; hatch?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-4 flex-1 overflow-hidden rounded-full bg-[#E3EEFF]">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color, backgroundImage: hatch ? "repeating-linear-gradient(135deg, rgba(255,255,255,.55) 0 3px, transparent 3px 7px)" : undefined }}
          initial={false}
          animate={{ width: `${Math.max((p / max) * 100, 0.8)}%` }}
          transition={tokens.bars}
        />
      </div>
      <span className="num w-[58px] shrink-0 text-right text-sm font-semibold text-ink">{(p * 100).toFixed(1)}%</span>
    </div>
  );
}

/** Side-by-side Naive Bayes vs Bayesian network bars with a difference column. */
export function ComparisonView({ rows, limit = 6 }: { rows: ComparisonRow[]; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, limit);
  const max = Math.max(0.05, ...shown.flatMap((r) => [r.nb, r.bn]));
  const biggest = rows.reduce((a, b) => (Math.abs(b.diff) > Math.abs(a.diff) ? b : a), rows[0]);
  const meaningful = Math.abs(biggest.diff) >= 0.005;

  return (
    <div>
      <p className="mb-4 text-base text-ink">
        {meaningful ? (
          <>
            The methods differ most on <DiseaseHint id={biggest.id} />: the Bayesian network gives <span className="num font-semibold">{signedPp(biggest.diff)}</span> compared with Naive Bayes, because it lets risk factors interact.
          </>
        ) : (
          <>The two methods agree here: no condition moves by more than half a percentage point.</>
        )}
      </p>

      <div className="scroll-thin overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[minmax(130px,1fr)_1.5fr_1.5fr_104px] gap-x-3 border-b border-line pb-2 text-sm font-semibold text-ink">
            <span>Condition</span>
            <span>Naive Bayes</span>
            <span>Bayesian network <span className="font-normal text-body">(striped)</span></span>
            <span className="text-right">Difference</span>
          </div>
          <ul>
            {shown.map((r) => {
              const color = DISEASE_COLORS[r.id].base;
              const d = r.diff * 100;
              const big = Math.abs(d) >= 2;
              return (
                <li key={r.id} className="grid grid-cols-[minmax(130px,1fr)_1.5fr_1.5fr_104px] items-center gap-x-3 border-b border-line/70 py-2.5">
                  <span className="flex items-center gap-2 text-base font-semibold text-ink">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                    <DiseaseHint id={r.id} />
                  </span>
                  <Bar p={r.nb} max={max} color={color} />
                  <Bar p={r.bn} max={max} color={color} hatch />
                  <span
                    className={cn(
                      "num justify-self-end rounded-full px-2.5 py-1 text-sm font-bold text-ink",
                      big ? (d > 0 ? "bg-[#DCE9FF]" : "bg-[#FFE9CC]") : "bg-mist",
                    )}
                    aria-label={`${diseaseName(r.id)} difference ${signedPp(r.diff)}`}
                  >
                    {d > 0.05 ? "▲ " : d < -0.05 ? "▼ " : "• "}
                    {signedPp(r.diff)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {rows.length > limit && (
        <div className="mt-3">
          <Button variant="ghost" size="sm" magnetic={false} onClick={() => setAll((v) => !v)}>
            {all ? "Show top conditions only" : `Show all ${rows.length} conditions`}
          </Button>
        </div>
      )}
    </div>
  );
}
