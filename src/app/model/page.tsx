import type { Metadata } from "next";
import { ModelExplorer } from "@/components/model/ModelExplorer";

export const metadata: Metadata = { title: "Model explorer" };

export default function ModelPage() {
  return <ModelExplorer />;
}
