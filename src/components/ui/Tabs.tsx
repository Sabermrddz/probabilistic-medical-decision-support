"use client";

import { motion } from "framer-motion";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion as tokens } from "@/lib/tokens";

export interface TabItem<T extends string> {
  value: T;
  label: ReactNode;
}

interface Props<T extends string> {
  value: T;
  onChange: (v: T) => void;
  tabs: TabItem<T>[];
  label: string;
  idPrefix: string;
  className?: string;
}

export const tabId = (prefix: string, v: string) => `${prefix}-tab-${v}`;
export const panelId = (prefix: string, v: string) => `${prefix}-panel-${v}`;

/** Accessible tab list with an animated underline. Render panels with role="tabpanel" and `panelId`. */
export function Tabs<T extends string>({ value, onChange, tabs, label, idPrefix, className }: Props<T>) {
  const group = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={cn("flex gap-1 border-b border-line", className)}>
      {tabs.map((t, i) => {
        const selected = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={tabId(idPrefix, t.value)}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={panelId(idPrefix, t.value)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "relative rounded-t-control px-5 py-3 text-lg font-semibold outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-accent/60",
              selected ? "text-ink" : "text-body hover:bg-accent-soft hover:text-ink",
            )}
          >
            {t.label}
            {selected && <motion.span layoutId={`${group}-underline`} transition={tokens.snappy} className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-accent" />}
          </button>
        );
      })}
    </div>
  );
}
