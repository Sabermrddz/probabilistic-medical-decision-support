"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ReplayIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Tex } from "@/components/ui/Tex";

/** `\htmlClass{fx-…}` wraps a part so CSS can color it and write it in (left-to-right wipe + fade). */
export const part = (cls: string, tex: string) => `\\htmlClass{${cls}}{${tex}}`;

interface Props {
  formulas: string[];
  label: string;
  caption?: string;
}

function FormulaStage({ formulas, label, animate }: { formulas: string[]; label: string; animate: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [play, setPlay] = useState(false);

  useEffect(() => {
    if (!animate || reduce) return;
    let id2 = 0;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => setPlay(true));
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [animate, reduce]);

  const isStatic = !animate || Boolean(reduce);

  return (
    <div ref={ref} className="fx space-y-3 overflow-x-auto" data-play={play} data-static={isStatic ? "true" : "false"} role="img" aria-label={label}>
      {formulas.map((f) => (
        <Tex key={f} tex={f} display />
      ))}
    </div>
  );
}

/** KaTeX formulas rendered immediately visible, with auto-play on first render and a Replay button. */
export function AnimatedFormula({ formulas, label, caption }: Props) {
  const [run, setRun] = useState(1); // Start at 1 to auto-play on mount

  return (
    <div className="rounded-card border border-line bg-white p-5 md:p-6">
      <FormulaStage key={run} formulas={formulas} label={label} animate={run > 0} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
        {caption ? <p className="max-w-[65ch] text-base leading-6 text-ink">{caption}</p> : <span />}
        <Button variant="secondary" size="sm" icon={<ReplayIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => setRun((r) => r + 1)}>
          Replay
        </Button>
      </div>
    </div>
  );
}
