"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion as tokens } from "@/lib/tokens";
import { ChevronDown } from "@/components/icons";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Controlled mode (used to force the section open while exporting). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  actions?: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
}

export function Collapsible({ title, subtitle, children, defaultOpen = false, open, onOpenChange, actions, className, headingLevel = 2 }: Props) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  const id = useId();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const toggle = () => {
    onOpenChange?.(!isOpen);
    if (open === undefined) setInner(!isOpen);
  };
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={toggle}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-card py-1 text-left outline-none focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-accent/60"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-strong bg-white text-accent-ink transition-colors group-hover:bg-accent-soft">
            <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={tokens.snappy} className="grid">
              <ChevronDown size={22} />
            </motion.span>
          </span>
          <span className="min-w-0">
            <Heading className="font-display text-2xl font-semibold text-ink">{title}</Heading>
            {subtitle && <span className="mt-0.5 block text-base text-body">{subtitle}</span>}
          </span>
        </button>
        {actions}
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={id}
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={tokens.soft}
            className={cn("overflow-hidden")}
          >
            <div className="pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
