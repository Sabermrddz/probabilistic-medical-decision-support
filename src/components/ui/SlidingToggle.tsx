"use client";

import { motion } from "framer-motion";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion as tokens } from "@/lib/tokens";

export interface ToggleOption<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
  /** Thumb background when selected */
  thumb?: string;
  /** Label color when selected */
  activeText?: string;
}

interface Props<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: ToggleOption<T>[];
  label: string;
  size?: "sm" | "md";
  className?: string;
  fullWidth?: boolean;
}

/** Radiogroup with a spring-driven sliding thumb. Arrow keys move the selection. */
export function SlidingToggle<T extends string>({ value, onChange, options, label, size = "md", className, fullWidth }: Props<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const active = options[index];

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let next = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + options.length) % options.length;
    else return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("relative grid rounded-control border border-line-strong bg-white p-1", fullWidth ? "w-full" : "w-fit max-w-full", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <motion.span
        aria-hidden="true"
        className="absolute bottom-1 left-1 top-1 rounded-[9px] shadow-[0_4px_10px_-4px_rgba(15,23,42,.4)]"
        style={{ width: `calc((100% - 8px) / ${options.length})` }}
        initial={false}
        animate={{ x: `${index * 100}%`, backgroundColor: active.thumb ?? "#2563EB" }}
        transition={tokens.snappy}
      />
      {options.map((o, i) => {
        const selected = i === index;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "relative z-10 flex items-center justify-center rounded-[9px] text-center font-semibold leading-tight outline-none transition-colors duration-150 focus-visible:outline-[3px] focus-visible:outline-offset-1 focus-visible:outline-accent/60",
              size === "sm"
                ? cn("min-h-9 min-w-0 px-2 py-1.5 text-sm", !fullWidth && "sm:min-w-[72px] sm:px-3")
                : cn("min-h-11 min-w-0 px-2.5 py-2 text-base", !fullWidth && "sm:min-w-[88px] sm:px-3"),
              !selected && "text-body hover:text-ink",
            )}
            style={selected ? { color: o.activeText ?? "#fff" } : undefined}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
