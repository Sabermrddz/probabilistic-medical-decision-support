"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useCallback, useEffect, useRef } from "react";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/Button";

const AUTO_MS = 9000;
const EASE = [0.22, 1, 0.36, 1] as const;

const CORNERS = [
  { cls: "left-3 top-3", rotate: 0, delay: 0.1 },
  { cls: "right-3 top-3", rotate: 90, delay: 0.2 },
  { cls: "bottom-3 right-3", rotate: 180, delay: 0.3 },
  { cls: "bottom-3 left-3", rotate: 270, delay: 0.4 },
] as const;

/** Blueprint registration marks that draw themselves in each corner of the panel. */
function CornerMarks({ reduce }: { reduce: boolean | null }) {
  return (
    <>
      {CORNERS.map((c) => (
        <svg
          key={c.cls}
          aria-hidden="true"
          viewBox="0 0 32 32"
          className={`pointer-events-none absolute h-8 w-8 text-accent ${c.cls}`}
          style={{ transform: `rotate(${c.rotate}deg)` }}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <motion.path
            d="M2 30V8a6 6 0 0 1 6-6h22"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduce ? 0.01 : 0.9, delay: reduce ? 0 : c.delay, ease: EASE }}
          />
        </svg>
      ))}
    </>
  );
}

export function Welcome({ onEnter }: { onEnter: () => void }) {
  const reduce = useReducedMotion();
  const fired = useRef(false);

  const enter = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    onEnter();
  }, [onEnter]);

  useEffect(() => {
    const t = window.setTimeout(enter, AUTO_MS);
    return () => window.clearTimeout(t);
  }, [enter]);

  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.16, delayChildren: reduce ? 0 : 0.3 } },
  };
  const line: Variants = {
    hidden: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 22, filter: reduce ? "blur(0px)" : "blur(8px)" },
    show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: reduce ? 0.01 : 0.85, ease: EASE } },
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to MediBayes"
      className="welcome-root blueprint-surface fixed inset-0 z-[100] grid place-items-center overflow-y-auto px-4 py-8"
      initial={false}
      exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: reduce ? 0.01 : 0.95, ease: [0.76, 0, 0.24, 1] } }}
    >
      <div className="blueprint-dots" aria-hidden="true" />
      <motion.div
        className="relative w-full max-w-[780px] overflow-hidden rounded-panel border border-line bg-white/90 px-6 py-12 text-center shadow-lift backdrop-blur-md md:px-16 md:py-16"
        exit={{ opacity: 0, y: -18, scale: 0.98, transition: { duration: 0.35 } }}
      >
        <CornerMarks reduce={reduce} />
        <span aria-hidden="true" className="scan-line pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent" />

        <motion.div variants={container} initial="hidden" animate="show" className="relative flex flex-col items-center">
          <motion.div variants={line} className="inline-flex items-center gap-2 rounded-full bg-accent/8 px-5 py-2 text-sm font-medium text-accent-ink">
            <span>MediBayes</span>
            <span className="text-accent/40">·</span>
            <span>Clinical Blueprint</span>
          </motion.div>

          <motion.p variants={line} className="mt-8 text-sm font-semibold uppercase tracking-[0.14em] text-body">
            Project Makers
          </motion.p>

          <motion.h1 variants={line} className="mt-3 max-w-[18ch] font-display text-[clamp(2.25rem,5.5vw,3.5rem)] font-bold leading-[1.1] text-ink">
            Mourad, Mostafa, Saber and Moumen Mesbah
          </motion.h1>

          <motion.div variants={line} className="mt-8 flex flex-col items-center gap-1">
            <p className="font-display text-xl font-semibold text-ink">
              Group 1 AI
            </p>
            <p className="text-base text-body">
              Supervised by Professor Radouane Baghiani
            </p>
          </motion.div>

          <motion.div variants={line} className="mt-10 flex flex-col items-center gap-4">
            <Button size="lg" onClick={enter} icon={<ArrowRight size={20} />} autoFocus>
              Enter
            </Button>
            <span className="text-sm text-body/70">Continuing automatically</span>
          </motion.div>
        </motion.div>

        <div className="absolute bottom-0 left-0 h-1 w-full overflow-hidden">
          <motion.span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-full origin-left bg-accent"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: AUTO_MS / 1000, ease: "linear" }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
