import type { BodySystemId, DiseaseId } from "./ids";

export const PALETTE = {
  blue: "#2563EB",
  teal: "#14B8A6",
  green: "#22C55E",
  amber: "#F59E0B",
  orange: "#F97316",
  red: "#EF4444",
  pink: "#EC4899",
  purple: "#8B5CF6",
  indigo: "#6366F1",
  cyan: "#06B6D4",
  slate: "#64748B",
} as const;

export interface DiseaseColor {
  /** Fill color for bars, dots, glows. */
  base: string;
  /** Dark shade for colored text (>= 7:1 on white). */
  ink: string;
  /** 12% tint for badges and chips. */
  soft: string;
  name: keyof typeof PALETTE;
}

function tint(hex: string, alpha: number): string {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${a}`;
}

function entry(name: keyof typeof PALETTE, ink: string): DiseaseColor {
  return { base: PALETTE[name], ink, soft: tint(PALETTE[name], 0.14), name };
}

/** Each disease keeps this color in charts, legends, badges, hint cards, the network and the 3D scene. */
export const DISEASE_COLORS: Record<DiseaseId, DiseaseColor> = {
  influenza: entry("blue", "#1E3A8A"),
  "common-cold": entry("teal", "#115E59"),
  "covid-19": entry("indigo", "#312E81"),
  "allergic-rhinitis": entry("green", "#14532D"),
  "strep-throat": entry("red", "#7F1D1D"),
  bronchitis: entry("amber", "#78350F"),
  pneumonia: entry("orange", "#7C2D12"),
  gastroenteritis: entry("pink", "#831843"),
  migraine: entry("purple", "#4C1D95"),
  "type-2-diabetes": entry("cyan", "#164E63"),
  other: entry("slate", "#1E293B"),
};

export const RISK_COLORS = { low: "#16A34A", watch: "#F59E0B", high: "#DC2626" } as const;

export const MATH_COLORS = {
  prior: "#2563EB",
  likelihood: "#0D9488",
  product: "#D97706",
  total: "#475569",
  posterior: "#4F46E5",
  risk: "#7C3AED",
} as const;

export const SYSTEM_COLORS: Record<BodySystemId, string> = {
  general: PALETTE.blue,
  "nose-throat": PALETTE.teal,
  "lungs-chest": PALETTE.orange,
  "head-eyes": PALETTE.purple,
  digestive: PALETTE.pink,
  metabolic: PALETTE.cyan,
};

type RGB = [number, number, number];
const HEAT_STOPS: Array<[number, RGB]> = [
  [0, [255, 255, 255]],
  [0.3, [191, 219, 254]],
  [0.55, [96, 165, 250]],
  [0.8, [37, 99, 235]],
  [1, [30, 58, 138]],
];

function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** White-to-deep-blue heatmap color for a probability in [0,1]. */
export function heatColor(v: number): string {
  const x = Math.min(1, Math.max(0, v));
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [t1, c1] = HEAT_STOPS[i];
    const [t0, c0] = HEAT_STOPS[i - 1];
    if (x <= t1) {
      const k = (x - t0) / (t1 - t0);
      const rgb = c0.map((c, j) => Math.round(c + (c1[j] - c) * k));
      return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    }
  }
  return "rgb(30, 58, 138)";
}

function luminance([r, g, b]: RGB): number {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** Pick the text color (ink or white) with the better contrast on a given heat value. */
export function heatTextColor(v: number): string {
  const m = heatColor(v).match(/\d+/g);
  const rgb: RGB = m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [255, 255, 255];
  const L = luminance(rgb);
  const onDark = 1.05 / (L + 0.05);
  const onInk = (L + 0.05) / (luminance(hexToRgb("#0F172A")) + 0.05);
  return onInk >= onDark ? "#0F172A" : "#FFFFFF";
}

/** Risk band for a posterior probability. */
export function riskBand(p: number): { id: "low" | "watch" | "high"; label: string; color: string } {
  if (p >= 0.7) return { id: "high", label: "Strong match", color: RISK_COLORS.high };
  if (p >= 0.4) return { id: "watch", label: "Possible match", color: RISK_COLORS.watch };
  return { id: "low", label: "Weak match", color: RISK_COLORS.low };
}
