"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ReplayIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Tex } from "@/components/ui/Tex";

/** `\htmlClass{fx-…}` wraps a part so CSS can color it and write it in (left-to-right wipe + fade). */
export const part = (cls: string, tex: string) => `\\htmlClass{${cls}}{${tex}}`;

interface Props {
  formulas: string[];
  label: string;
}

/** KaTeX formulas that write themselves term by term when they scroll into view, with a Replay button. */
export function AnimatedFormula({ formulas, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    if (!inView) return;
    setPlay(false);
    let id2 = 0;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => setPlay(true));
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [inView, run]);

  return (
    <div className="rounded-card border border-line bg-white p-4 md:p-6">
      <div ref={ref} className="fx space-y-3 overflow-x-auto" data-play={play} data-static={reduce ? "true" : "false"} role="img" aria-label={label}>
        {formulas.map((f) => (
          <Tex key={f} tex={f} display />
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant="secondary" size="sm" icon={<ReplayIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => setRun((r) => r + 1)}>
          Replay
        </Button>
      </div>
    </div>
  );
}
