"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { motion as tokens } from "@/lib/tokens";

interface Props {
  value: number;
  format?: (n: number) => string;
  className?: string;
}

/** Spring-animated number in tabular mono. */
export function Counter({ value, format = (n) => n.toFixed(1), className }: Props) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const spring = useSpring(mv, tokens.bars);
  const text = useTransform(spring, (v) => format(v));

  useEffect(() => {
    if (reduce) {
      mv.jump(value);
      spring.jump(value);
    } else {
      mv.set(value);
    }
  }, [value, reduce, mv, spring]);

  return <motion.span className={cn("num", className)}>{text}</motion.span>;
}

export const pctFormat = (digits = 1) => (n: number) => `${(n * 100).toFixed(digits)}%`;
