import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "frost" | "solid" | "inset";

interface PanelProps extends HTMLAttributes<HTMLElement> {
  variant?: Variant;
  as?: "section" | "div" | "article" | "aside" | "header";
  children: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  frost: "bg-white/90 border border-line shadow-card rounded-panel",
  solid: "bg-white border border-line shadow-card rounded-panel",
  inset: "bg-mist/90 border border-line rounded-card",
};

/** The only container: text, charts and the 3D scene always sit on a white or frosted panel. */
export function Panel({ variant = "frost", as: Tag = "section", className, children, ...rest }: PanelProps) {
  return (
    <Tag className={cn(VARIANTS[variant], className)} {...rest}>
      {children}
    </Tag>
  );
}

export function PanelHeading({ eyebrow, title, children, className }: { eyebrow?: string; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-1 text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">{eyebrow}</p>}
        <h2 className="font-display text-2xl font-semibold text-ink md:text-[28px]">{title}</h2>
      </div>
      {children}
    </div>
  );
}
