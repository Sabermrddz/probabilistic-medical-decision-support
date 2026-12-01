"use client";

import { SlidingToggle } from "@/components/ui/SlidingToggle";
import type { SymptomState } from "@/lib/ids";

/** Present / Absent / Unknown sliding 3-state toggle. */
export function SymptomToggle({ value, onChange, name }: { value: SymptomState; onChange: (v: SymptomState) => void; name: string }) {
  return (
    <SlidingToggle<SymptomState>
      size="sm"
      label={`${name}: present, absent or unknown`}
      value={value}
      onChange={onChange}
      options={[
        { value: "present", label: "Present", thumb: "#2563EB", activeText: "#FFFFFF" },
        { value: "absent", label: "Absent", thumb: "#334155", activeText: "#FFFFFF" },
        { value: "unknown", label: "Unknown", thumb: "#DCE9FF", activeText: "#0F172A" },
      ]}
    />
  );
}
