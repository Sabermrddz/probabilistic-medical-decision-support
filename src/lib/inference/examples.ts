/** Small worked examples for the Methods page. All numbers are computed here, never typed in the UI. */

export interface ExampleStep {
  label: string;
  factor: number;
  before: number;
  after: number;
}

export interface ExampleChain {
  label: string;
  start: number;
  startLabel: string;
  steps: ExampleStep[];
  score: number;
}

export interface NaiveBayesExample {
  chains: [ExampleChain, ExampleChain];
  total: number;
  posteriorFlu: number;
  posteriorNotFlu: number;
}

export const NB_EXAMPLE_INPUT = {
  priorFlu: 0.1,
  feverGivenFlu: 0.8,
  feverGivenNotFlu: 0.1,
  coughGivenFlu: 0.7,
  coughGivenNotFlu: 0.2,
} as const;

function chain(label: string, startLabel: string, start: number, factors: Array<[string, number]>): ExampleChain {
  let running = start;
  const steps = factors.map(([l, factor]) => {
    const before = running;
    running = before * factor;
    return { label: l, factor, before, after: running };
  });
  return { label, startLabel, start, steps, score: running };
}

export function naiveBayesExample(): NaiveBayesExample {
  const i = NB_EXAMPLE_INPUT;
  const flu = chain("Flu", "P(Flu)", i.priorFlu, [
    ["P(Fever | Flu)", i.feverGivenFlu],
    ["P(Cough | Flu)", i.coughGivenFlu],
  ]);
  const notFlu = chain("Not flu", "P(not Flu)", 1 - i.priorFlu, [
    ["P(Fever | not Flu)", i.feverGivenNotFlu],
    ["P(Cough | not Flu)", i.coughGivenNotFlu],
  ]);
  const total = flu.score + notFlu.score;
  return { chains: [flu, notFlu], total, posteriorFlu: flu.score / total, posteriorNotFlu: notFlu.score / total };
}

export const BN_EXAMPLE_INPUT = {
  pVaccinated: 0.6,
  pFluGivenVaccinated: 0.04,
  pFluGivenUnvaccinated: 0.12,
  pFeverGivenFlu: 0.8,
  pFeverGivenNotFlu: 0.1,
} as const;

export interface BayesNetExampleRow {
  vaccinated: boolean;
  flu: boolean;
  pV: number;
  pFlu: number;
  pFever: number;
  joint: number;
}

export interface BayesNetExample {
  rows: BayesNetExampleRow[];
  sumFlu: number;
  sumNotFlu: number;
  total: number;
  posteriorFlu: number;
  posteriorNotFlu: number;
}

/** Vaccinated -> Flu -> Fever. Query P(Flu | Fever = yes) by enumerating the hidden variable Vaccinated. */
export function bayesNetExample(): BayesNetExample {
  const i = BN_EXAMPLE_INPUT;
  const rows: BayesNetExampleRow[] = [];
  for (const flu of [true, false]) {
    for (const vaccinated of [true, false]) {
      const pV = vaccinated ? i.pVaccinated : 1 - i.pVaccinated;
      const pFluYes = vaccinated ? i.pFluGivenVaccinated : i.pFluGivenUnvaccinated;
      const pFlu = flu ? pFluYes : 1 - pFluYes;
      const pFever = flu ? i.pFeverGivenFlu : i.pFeverGivenNotFlu;
      rows.push({ vaccinated, flu, pV, pFlu, pFever, joint: pV * pFlu * pFever });
    }
  }
  const sumFlu = rows.filter((r) => r.flu).reduce((a, r) => a + r.joint, 0);
  const sumNotFlu = rows.filter((r) => !r.flu).reduce((a, r) => a + r.joint, 0);
  const total = sumFlu + sumNotFlu;
  return { rows, sumFlu, sumNotFlu, total, posteriorFlu: sumFlu / total, posteriorNotFlu: sumNotFlu / total };
}
