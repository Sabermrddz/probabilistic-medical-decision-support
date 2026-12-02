import type { ReactNode } from "react";
import { GLOSSARY } from "@/lib/glossary";
import type { DiseaseId, SymptomId } from "@/lib/ids";
import { cn } from "@/lib/utils";

type TermProps = ({ kind: "symptom"; id: SymptomId } | { kind: "disease"; id: DiseaseId }) & {
  children?: ReactNode;
  className?: string;
};

/**
 * Wraps every symptom and disease name in the app. The hint card itself is rendered once by <HintHost />
 * (portal, collision-aware, hover / focus / tap), so hundreds of terms stay cheap.
 */
export function TermHint({ kind, id, children, className }: TermProps) {
  const label = kind === "symptom" ? GLOSSARY.symptoms[id].name : GLOSSARY.diseases[id].name;
  return (
    <span tabIndex={0} data-term={kind} data-term-id={id} className={cn("term", className)}>
      {children ?? label}
    </span>
  );
}

export function SymptomHint({ id, children, className }: { id: SymptomId; children?: ReactNode; className?: string }) {
  return (
    <TermHint kind="symptom" id={id} className={className}>
      {children}
    </TermHint>
  );
}

export function DiseaseHint({ id, children, className }: { id: DiseaseId; children?: ReactNode; className?: string }) {
  return (
    <TermHint kind="disease" id={id} className={className}>
      {children}
    </TermHint>
  );
}

export function PriorHint({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <span tabIndex={0} data-term="prior" className={cn("term", className)}>
      {children ?? "Prior"}
    </span>
  );
}
