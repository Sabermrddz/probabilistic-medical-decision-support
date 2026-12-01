"use client";

import { motion } from "framer-motion";
import { DiseaseHint } from "@/components/hint/TermHint";
import { Counter, pctFormat } from "@/components/ui/Counter";
import { DISEASE_COLORS } from "@/lib/colors";
import type { DiseaseMap, Ranked } from "@/lib/inference";
import { motion as tokens } from "@/lib/tokens";
import { diseaseName } from "@/lib/glossary";
import { cn } from "@/lib/utils";

interface Props {
  ranking: Ranked[];
  limit?: number;
  /** Draws a tick at each disease's prior so the move from prior to posterior is visible. */
  prior?: DiseaseMap<number>;
  className?: string;
  label?: string;
  /** Tighter rows for sidebars. */
  dense?: boolean;
}

/** Ranked, animated bars: color dot + name + percentage on every row. */
export function PosteriorBars({ ranking, limit, prior, className, label = "Ranked conditions", dense = false }: Props) {
  const rows = limit ? ranking.slice(0, limit) : ranking;
  return (
    <ol className={cn(dense ? "space-y-1.5" : "space-y-3.5", className)} aria-label={label}>
      {rows.map((r, i) => {
        const color = DISEASE_COLORS[r.id];
        return (
          <motion.li key={r.id} layout="position" transition={tokens.soft}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn("flex min-w-0 items-center gap-2.5 font-semibold text-ink", dense ? "text-sm" : "text-base")}>
                <span className="num w-5 shrink-0 text-sm font-medium text-muted">{i + 1}</span>
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: color.base }} aria-hidden="true" />
                <DiseaseHint id={r.id} />
              </span>
              <Counter value={r.p} format={pctFormat(1)} className={cn("shrink-0 font-semibold text-ink", dense ? "text-sm" : "text-base")} />
            </div>
            <div className={cn("relative overflow-hidden rounded-full bg-[#E3EEFF]", dense ? "mt-0.5 h-2" : "mt-1.5 h-3.5")} role="img" aria-label={`${diseaseName(r.id)} ${(r.p * 100).toFixed(1)} percent`}>
              <motion.div className="h-full rounded-full" style={{ backgroundColor: color.base }} initial={false} animate={{ width: `${Math.max(r.p * 100, 0.6).toFixed(1)}%` }} transition={tokens.bars} />
              {prior && (
                <span
                  className="absolute top-0 h-full w-[3px] rounded-full bg-ink/80 ring-1 ring-white"
                  style={{ left: `calc(${Math.min(prior[r.id] * 100, 99.5).toFixed(1)}% - 1px)` }}
                  title={`Prior ${(prior[r.id] * 100).toFixed(1)}%`}
                />
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
