"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ResultsDashboard } from "@/components/diagnosis/ResultsDashboard";
import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { ArrowRight, FileIcon, ImageIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { PATIENTS, isPatientId, type PatientId, type TestPatient } from "@/data/patients";
import { exportNodeToPdf, exportNodeToPng } from "@/lib/exportFile";
import { diseaseName } from "@/lib/glossary";
import { RISK_FACTOR_IDS, SYMPTOM_IDS, emptyEvidence, type Method, type SymptomId } from "@/lib/ids";
import { infer, type Evidence } from "@/lib/inference";
import { MODEL, RAW_MODEL } from "@/lib/model";
import { motion as tokens } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { useApp } from "@/store/useApp";

function toEvidence(p: TestPatient): Evidence {
  return { symptoms: { ...emptyEvidence(), ...p.symptoms }, profile: p.profile };
}

const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

function Overview({ patient }: { patient: TestPatient }) {
  const stateLabel = (f: (typeof RISK_FACTOR_IDS)[number]) => {
    const s = patient.profile[f];
    return s ? RAW_MODEL.riskFactors[f].states.find((x) => x.id === s)?.label ?? s : "Not sure";
  };
  const present = SYMPTOM_IDS.filter((s) => patient.symptoms[s] === "present");
  const absent = SYMPTOM_IDS.filter((s) => patient.symptoms[s] === "absent");
  const unknown = SYMPTOM_IDS.length - present.length - absent.length;
  return (
    <Panel className="p-6 md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-4xl font-semibold">
          {patient.name}, <span className="num">{patient.age}</span>
        </h2>
        <span className="rounded-full bg-accent-soft px-4 py-1.5 text-base font-semibold text-accent-ink ring-1 ring-line-strong">{patient.kind} case</span>
      </div>
      <p className="mt-3 max-w-[70ch] text-lg text-ink">{patient.story}</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-base font-bold text-ink">Profile</h3>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
            {RISK_FACTOR_IDS.map((f) => (
              <div key={f} className="contents">
                <dt className="text-body">{RAW_MODEL.riskFactors[f].label}</dt>
                <dd className="font-semibold text-ink">{stateLabel(f)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="text-base font-bold text-ink">Symptoms</h3>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Present symptoms">
            {present.map((s) => (
              <li key={s} className="rounded-full bg-[#DCE9FF] px-3 py-1 text-base font-medium text-[#1E3A8A]">
                <span className="sr-only">Present: </span>
                <span aria-hidden="true">＋ </span>
                <SymptomHint id={s} />
              </li>
            ))}
          </ul>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Absent symptoms">
            {absent.map((s) => (
              <li key={s} className="rounded-full bg-[#E2E8F0] px-3 py-1 text-base font-medium text-[#1E293B]">
                <span className="sr-only">Absent: </span>
                <span aria-hidden="true">− </span>
                <SymptomHint id={s} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-body">{unknown} other symptoms left unknown.</p>
        </div>
      </div>
    </Panel>
  );
}

export function PatientsView() {
  const router = useRouter();
  const loadCase = useApp((s) => s.loadCase);
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [chosen, setChosen] = useState<PatientId | null>(null);
  const sel: PatientId = chosen ?? (isPatientId(hash) ? hash : "classic");
  const [method, setMethod] = useState<Method>("naive-bayes");
  const [mathOpen, setMathOpen] = useState(false);
  const [busy, setBusy] = useState<"png" | "pdf" | null>(null);
  const [done, setDone] = useState<"png" | "pdf" | null>(null);
  const report = useRef<HTMLDivElement>(null);

  const patient = PATIENTS.find((p) => p.id === sel) ?? PATIENTS[0];
  const evidence = useMemo(() => toEvidence(patient), [patient]);
  const order = useMemo(() => Object.keys(patient.symptoms) as SymptomId[], [patient]);
  const overviews = useMemo(
    () =>
      PATIENTS.map((p) => {
        const e = toEvidence(p);
        const nb = infer(MODEL, e, "naive-bayes").ranking[0];
        const bn = infer(MODEL, e, "bayesian-network").ranking[0];
        return { id: p.id, nb, bn };
      }),
    [],
  );

  function choose(id: PatientId) {
    setChosen(id);
    setMathOpen(false);
    window.history.replaceState(null, "", `#${id}`);
  }

  async function runExport(kind: "png" | "pdf") {
    const node = report.current;
    if (!node || busy) return;
    setBusy(kind);
    const wasOpen = mathOpen;
    setMathOpen(true);
    await new Promise((r) => window.setTimeout(r, 1100));
    try {
      const name = `medibayes-${patient.id}`;
      if (kind === "png") await exportNodeToPng(node, `${name}.png`);
      else await exportNodeToPdf(node, `${name}.pdf`);
      setDone(kind);
      window.setTimeout(() => setDone(null), 2200);
    } finally {
      setBusy(null);
      setMathOpen(wasOpen);
    }
  }

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-12">
      <aside className="min-w-0 lg:col-span-3" aria-label="Test patients">
        <Panel className="p-4 lg:sticky lg:top-28">
          <p className="px-2 text-sm font-semibold uppercase tracking-[0.12em] text-accent-ink">Test patients</p>
          <ul className="scroll-thin mt-2 flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1.5 lg:overflow-visible">
            {PATIENTS.map((p) => {
              const o = overviews.find((x) => x.id === p.id);
              const active = p.id === sel;
              return (
                <li key={p.id} className="min-w-[260px] lg:min-w-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => choose(p.id)}
                    className={cn("relative w-full rounded-card p-3.5 text-left outline-none transition-colors focus-visible:outline-[3px] focus-visible:outline-accent/60", !active && "hover:bg-accent-soft")}
                  >
                    {active && <motion.span layoutId="patient-hl" transition={tokens.snappy} className="absolute inset-0 rounded-card border-2 border-accent bg-accent-soft" />}
                    <span className="relative block">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-xl font-semibold text-ink">{p.name}</span>
                        <span className="text-sm font-semibold text-accent-ink">{p.kind}</span>
                      </span>
                      <span className="mt-0.5 block text-base text-body">{p.summary}</span>
                      {o && (
                        <span className="mt-2 block space-y-0.5 text-sm text-ink">
                          <span className="block">
                            Naive Bayes: <span className="font-semibold">{diseaseName(o.nb.id)}</span> <span className="num">{(o.nb.p * 100).toFixed(0)}%</span>
                          </span>
                          <span className="block">
                            Network: <span className="font-semibold">{diseaseName(o.bn.id)}</span> <span className="num">{(o.bn.p * 100).toFixed(0)}%</span>
                          </span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      </aside>

      <div className="min-w-0 space-y-4 lg:col-span-9">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" icon={<ImageIcon size={18} />} iconPosition="left" loading={busy === "png"} success={done === "png"} disabled={busy !== null} onClick={() => runExport("png")}>
            {done === "png" ? "PNG saved" : "Export as PNG"}
          </Button>
          <Button variant="secondary" size="sm" icon={<FileIcon size={18} />} iconPosition="left" loading={busy === "pdf"} success={done === "pdf"} disabled={busy !== null} onClick={() => runExport("pdf")}>
            {done === "pdf" ? "PDF saved" : "Export as PDF"}
          </Button>
          <Button
            size="sm"
            icon={<ArrowRight size={18} />}
            onClick={() => {
              loadCase(patient.profile, patient.symptoms, 2);
              router.push("/diagnosis");
            }}
          >
            Open in Diagnosis
          </Button>
          <p className="text-sm text-body">Exports include the full math breakdown.</p>
        </div>

        <div ref={report} className="w-full min-w-0 space-y-5 overflow-hidden rounded-panel bg-[#F4F9FF] p-3 md:p-4">
          <Overview patient={patient} />
          <ResultsDashboard evidence={evidence} order={order} method={method} onMethodChange={setMethod} mathOpen={mathOpen} onMathOpenChange={setMathOpen} slug={patient.id} />
          <p className="px-2 pb-1 text-sm text-body">
            Report: {patient.name}, {patient.kind.toLowerCase()} case · leading match <DiseaseHint id={infer(MODEL, evidence, method).ranking[0].id} />
          </p>
        </div>
      </div>
    </div>
  );
}
