import type { BodySystemId, DiseaseId } from "@/lib/ids";

/** Shared geometry between the 3D scene, the SVG fallback and the DOM hotspot pins. */
export const BODY_HEIGHT = 3.6;
export const CAMERA_Z = 9;
export const FOV = 30;
const VISIBLE_H = 2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360);

/** Vertical position (% of the stage height) of a point at body-height fraction f (0 feet … 1 top of head). */
export const screenTopPct = (f: number) => 50 - (f - 0.5) * (BODY_HEIGHT / VISIBLE_H) * 100;

/** Organ glows. Positions are fractions of body height: x right, y up from the feet, z toward the back (front is negative). */
export interface Organ {
  disease: DiseaseId;
  label: string;
  pos: [number, number, number];
  size: [number, number, number];
}

export const ORGANS: Organ[] = [
  { disease: "migraine", label: "Brain", pos: [0, 0.9, -0.004], size: [0.055, 0.045, 0.05] },
  { disease: "allergic-rhinitis", label: "Nasal passage", pos: [-0.014, 0.858, -0.068], size: [0.011, 0.016, 0.011] },
  { disease: "common-cold", label: "Nasal passage", pos: [0.014, 0.858, -0.068], size: [0.011, 0.016, 0.011] },
  { disease: "strep-throat", label: "Throat", pos: [0, 0.762, -0.01], size: [0.02, 0.026, 0.02] },
  { disease: "bronchitis", label: "Airways", pos: [0, 0.69, -0.016], size: [0.02, 0.03, 0.016] },
  { disease: "pneumonia", label: "Left lung", pos: [-0.052, 0.652, -0.018], size: [0.034, 0.06, 0.034] },
  { disease: "covid-19", label: "Right lung", pos: [0.052, 0.652, -0.018], size: [0.034, 0.06, 0.034] },
  { disease: "type-2-diabetes", label: "Pancreas", pos: [0.012, 0.575, -0.012], size: [0.05, 0.014, 0.018] },
  { disease: "gastroenteritis", label: "Gut", pos: [0, 0.515, -0.018], size: [0.058, 0.04, 0.034] },
];

export interface Region {
  system: BodySystemId;
  label: string;
  /** Where the organ sits */
  organF: number;
  /** Where the pin label sits (can differ so labels never collide) */
  pinF: number;
  side: "left" | "right";
  diseases: DiseaseId[];
}

export const REGIONS: Region[] = [
  { system: "head-eyes", label: "Head and eyes", organF: 0.9, pinF: 0.93, side: "right", diseases: ["migraine"] },
  { system: "nose-throat", label: "Nose and throat", organF: 0.81, pinF: 0.86, side: "left", diseases: ["allergic-rhinitis", "common-cold", "strep-throat"] },
  { system: "lungs-chest", label: "Lungs and chest", organF: 0.66, pinF: 0.69, side: "right", diseases: ["bronchitis", "pneumonia", "covid-19"] },
  { system: "metabolic", label: "Sugar balance", organF: 0.575, pinF: 0.6, side: "left", diseases: ["type-2-diabetes"] },
  { system: "digestive", label: "Stomach and gut", organF: 0.515, pinF: 0.4, side: "right", diseases: ["gastroenteritis"] },
  { system: "general", label: "Whole body", organF: 0.34, pinF: 0.29, side: "left", diseases: ["influenza"] },
];
