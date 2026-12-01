"use client";

import { SlidingToggle } from "@/components/ui/SlidingToggle";
import { METHOD_LABEL, type Method } from "@/lib/ids";

export const METHOD_BLURB: Record<Method, string> = {
  "naive-bayes": "Risk factors nudge the starting probability, and each symptom is treated as independent evidence.",
  "bayesian-network": "Risk factors are parents of the disease, so they can interact, and unknown ones are summed out.",
};

export function MethodToggle({ value, onChange, size = "md" }: { value: Method; onChange: (m: Method) => void; size?: "sm" | "md" }) {
  return (
    <SlidingToggle<Method>
      label="Inference method"
      size={size}
      value={value}
      onChange={onChange}
      options={[
        { value: "naive-bayes", label: METHOD_LABEL["naive-bayes"], thumb: "#2563EB" },
        { value: "bayesian-network", label: METHOD_LABEL["bayesian-network"], thumb: "#4F46E5" },
      ]}
    />
  );
}
