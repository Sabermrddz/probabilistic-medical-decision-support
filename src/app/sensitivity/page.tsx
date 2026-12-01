import type { Metadata } from "next";
import { SensitivityLab } from "@/components/sensitivity/SensitivityLab";

export const metadata: Metadata = { title: "Sensitivity" };

export default function SensitivityPage() {
  return <SensitivityLab />;
}
