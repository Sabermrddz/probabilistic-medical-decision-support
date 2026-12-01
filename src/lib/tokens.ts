/**
 * Design tokens: the single TS source for spacing, radii, shadows and motion.
 * Colors live in ./colors.ts. CSS variables in globals.css mirror these values.
 */
import type { Transition } from "framer-motion";

export const space = { 0.5: 4, 1: 8, 2: 16, 3: 24, 4: 32, 5: 40, 6: 48, 8: 64, 10: 80, 12: 96 } as const;

export const radii = { chip: 8, control: 12, card: 16, panel: 24, pill: 999 } as const;

export const shadows = {
  card: "0 1px 0 rgba(37,99,235,.05), 0 2px 6px rgba(15,23,42,.04), 0 14px 32px -12px rgba(37,99,235,.18)",
  lift: "0 1px 0 rgba(37,99,235,.05), 0 2px 6px rgba(15,23,42,.05), 0 24px 48px -16px rgba(37,99,235,.28)",
  pop: "0 2px 4px rgba(15,23,42,.06), 0 18px 40px -8px rgba(15,23,42,.22)",
} as const;

export const palette = {
  ink: "#0F172A",
  body: "#334155",
  accent: "#2563EB",
  accentHover: "#1D4ED8",
  accentPressed: "#1E40AF",
  accentSoft: "#EAF2FF",
  line: "#D6E6FF",
  lineStrong: "#BBD7FF",
  gridBlue: "#BBD7FF",
  skyTop: "#E8F2FF",
} as const;

export const motion = {
  snappy: { type: "spring", stiffness: 520, damping: 34, mass: 0.7 } satisfies Transition,
  soft: { type: "spring", stiffness: 260, damping: 28, mass: 1 } satisfies Transition,
  pop: { type: "spring", stiffness: 700, damping: 30, mass: 0.8 } satisfies Transition,
  magnet: { type: "spring", stiffness: 180, damping: 16, mass: 0.5 } satisfies Transition,
  bars: { type: "spring", stiffness: 140, damping: 22, mass: 1 } satisfies Transition,
  fade: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } satisfies Transition,
  stagger: 0.06,
  hintDelayMs: 150,
} as const;

/** Standard enter animation for stacked content. */
export const rise = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: motion.soft },
} as const;

export const container = {
  hidden: {},
  show: { transition: { staggerChildren: motion.stagger, delayChildren: 0.04 } },
} as const;
