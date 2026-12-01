/** Percentage with fixed digits: 0.7568 -> "75.7%". */
export function pct(p: number, digits = 1): string {
  return `${(p * 100).toFixed(digits)}%`;
}

/** Plain-text probability/score: 4 decimals, scientific notation when tiny. */
export function fmt(x: number): string {
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 0.0001 && a < 1e6) return x.toFixed(4);
  return x.toExponential(2);
}

/** LaTeX version of `fmt`. */
export function texNum(x: number): string {
  const s = fmt(x);
  if (!s.includes("e")) return s;
  const [m, e] = s.split("e");
  return `${m}\\times 10^{${Number(e)}}`;
}

/** Signed percentage-point difference: +2.3 pp / -0.4 pp. */
export function signedPp(diff: number): string {
  const v = diff * 100;
  const sign = v > 0.05 ? "+" : v < -0.05 ? "−" : "±";
  return `${sign}${Math.abs(v).toFixed(1)} pp`;
}

export function times(ratio: number): string {
  return ratio >= 10 ? `${ratio.toFixed(0)}×` : `${ratio.toFixed(1)}×`;
}
