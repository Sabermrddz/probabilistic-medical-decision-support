import type { Metadata } from "next";
import { PatientsView } from "@/components/patients/PatientsView";

export const metadata: Metadata = { title: "Test patients" };

export default function PatientsPage() {
  return <PatientsView />;
}
