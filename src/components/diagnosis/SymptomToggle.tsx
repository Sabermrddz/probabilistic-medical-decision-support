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
        { value: "present", label: "Present", thumb: "#15803D", activeText: "#FFFFFF" },
        { value: "absent", label: "Absent", thumb: "#DC2626", activeText: "#FFFFFF" },
        { value: "unknown", label: "Unknown", thumb: "#E2E8F0", activeText: "#334155" },
      ]}
    />
  );
}
