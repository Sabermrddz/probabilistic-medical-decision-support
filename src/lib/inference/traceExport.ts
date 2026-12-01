import { DISEASE_IDS, METHOD_LABEL, RISK_FACTOR_IDS, SYMPTOM_IDS, type RiskFactorId } from "../ids";
import { diseaseName, symptomName } from "../glossary";
import { RAW_MODEL } from "../model";
import { fmt } from "../format";
import type { Trace } from "./types";

function stateLabel(factor: RiskFactorId, state: string | null): string {
  if (!state) return "unknown";
  return RAW_MODEL.riskFactors[factor].states.find((s) => s.id === state)?.label ?? state;
}

function assignmentLabel(a: Record<RiskFactorId, string>): string {
  return RISK_FACTOR_IDS.map((f) => `${f}=${a[f]}`).join(", ");
}

/** Plain Markdown (with ASCII math) of every operation in the trace, for copy / download. */
export function traceToMarkdown(trace: Trace): string {
  const L: string[] = [];
  L.push(`# MediBayes — math breakdown (${METHOD_LABEL[trace.method]})`, "");
  L.push("## Evidence", "");
  L.push("Risk profile: " + trace.profile.map((p) => `${p.factor}: ${stateLabel(p.factor, p.state)}`).join("; "));
  L.push("Observed symptoms: " + (trace.observed.length ? trace.observed.map((o) => `${symptomName(o.symptom)} (${o.state})`).join(", ") : "none"));
  L.push("Skipped (unknown): " + (trace.skipped.length ? trace.skipped.map(symptomName).join(", ") : "none"), "");

  L.push("## Step 1 — prior P(D)", "");
  if (trace.method === "naive-bayes") {
    L.push("Each known risk factor multiplies the prior; the results are renormalized.", "");
    for (const r of trace.step1.rows) {
      const parts = r.factors.filter((f) => f.multiplier !== null).map((f) => `x ${fmt(f.multiplier ?? 1)} (${f.factor}=${f.state})`);
      L.push(`- ${diseaseName(r.disease)}: ${fmt(r.base)} ${parts.join(" ")} = ${fmt(r.unnormalized)}; / ${fmt(trace.step1.normalizer)} = ${fmt(r.normalized)}`);
    }
  } else {
    L.push(`Disease CPT P(D | risk factors) for ${trace.step1.assignments.length} risk-factor assignment(s).`, "");
    for (const a of trace.step1.assignments.slice(0, 12)) {
      L.push(`Assignment ${a.index + 1} [${assignmentLabel(a.assignment)}], P(assignment) = ${fmt(a.weight)}`);
      for (const r of a.rows) {
        const parts = r.factors.map((f) => `x ${fmt(f.multiplier ?? 1)}`).concat(r.interactions.map((i) => `x ${fmt(i.multiplier)} (interaction)`));
        L.push(`- ${diseaseName(r.disease)}: ${fmt(r.base)} ${parts.join(" ")} = ${fmt(r.unnormalized)}; / ${fmt(a.normalizer)} = ${fmt(r.normalized)}`);
      }
    }
    if (trace.step1.assignments.length > 12) L.push(`… ${trace.step1.assignments.length - 12} more assignments (all are used in Step 3).`);
  }
  L.push("");

  L.push("## Step 2 — symptom likelihoods P(symptom | D)", "");
  for (const row of trace.step2) {
    if (row.state === "unknown") {
      L.push(`- ${symptomName(row.symptom)}: unknown, skipped (sums out to 1)`);
      continue;
    }
    const cells = DISEASE_IDS.map((d) => `${diseaseName(d)} ${row.state === "present" ? "P" : "1 - P"} = ${fmt(row.cells[d].used ?? 0)}`);
    L.push(`- ${symptomName(row.symptom)} (${row.state}): ${cells.join("; ")}`);
  }
  L.push("");

  L.push("## Step 3 — running product" + (trace.method === "bayesian-network" ? " of likelihoods" : ""), "");
  for (const row of trace.step3) {
    const chain = [fmt(row.start), ...row.steps.map((s) => `x ${fmt(s.factor)} = ${fmt(s.after)}`)].join(" ");
    L.push(`- ${diseaseName(row.disease)}: ${chain}; ln = ${row.logScore.toFixed(4)}`);
  }
  L.push("");

  if (trace.method === "bayesian-network") {
    L.push("## Enumeration — P(assignment) x P(D | assignment) x likelihood product", "");
    L.push("| # | risk factors | disease | P(r) | P(D|r) | likelihood | joint |", "|---|---|---|---|---|---|---|");
    for (const r of trace.enumeration) {
      L.push(`| ${r.index + 1} | ${assignmentLabel(r.assignment)} | ${diseaseName(r.disease)} | ${fmt(r.weight)} | ${fmt(r.cpt)} | ${fmt(r.likelihood)} | ${fmt(r.joint)} |`);
    }
    L.push("");
  }

  L.push("## Step 4 — normalizing total", "");
  L.push(DISEASE_IDS.map((d) => fmt(trace.step4.scores[d])).join(" + ") + ` = ${fmt(trace.step4.total)}`, "");

  L.push("## Step 5 — posterior = score / total", "");
  for (const r of trace.step5) L.push(`- ${diseaseName(r.disease)}: ${fmt(r.score)} / ${fmt(r.total)} = ${fmt(r.posterior)} (${(r.posterior * 100).toFixed(2)}%)`);
  L.push("");
  L.push(`Symptoms in model: ${SYMPTOM_IDS.length}; observed: ${trace.observed.length}.`);
  return L.join("\n");
}
