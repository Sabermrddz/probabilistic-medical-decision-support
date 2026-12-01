"use client";

import { DiseaseHint, SymptomHint } from "@/components/hint/TermHint";
import { Button } from "@/components/ui/Button";
import { FlagIcon, FlaskIcon, QuestionIcon } from "@/components/icons";
import { CONFIRM_THRESHOLD, type Decision, type NextQuestion } from "@/lib/inference";
import type { SymptomId, SymptomState } from "@/lib/ids";

export function DecisionPanel({ decision }: { decision: Decision }) {
  return (
    <div>
      <h3 className="font-display text-xl font-semibold text-ink">Decision support</h3>
      <div className="mt-3 space-y-3">
        {decision.redFlags.map((f) => (
          <div key={f.id} className="rounded-card border-2 border-[#DC2626]/45 bg-[#FFF1F1] p-4">
            <p className="flex items-center gap-2 text-base font-bold text-[#7F1D1D]">
              <FlagIcon size={20} />
              <span className="rounded-md bg-[#DC2626] px-2 py-0.5 text-sm text-white">High priority</span>
            </p>
            <p className="mt-2 text-base font-semibold text-ink">{f.title}</p>
            <p className="mt-1 text-base text-body">{f.detail}</p>
          </div>
        ))}
        {decision.confirmation ? (
          <div className="rounded-card border border-[#BBD7FF] bg-[#EAF2FF] p-4">
            <p className="flex items-center gap-2 text-base font-bold text-accent-ink">
              <FlaskIcon size={20} />
              Confirmation test suggested
            </p>
            <p className="mt-1 text-base text-ink">
              <DiseaseHint id={decision.confirmation.disease} /> leads at <span className="num font-semibold">{(decision.top.p * 100).toFixed(1)}%</span>. Next step: {decision.confirmation.test}.
            </p>
          </div>
        ) : (
          <p className="rounded-card bg-mist p-4 text-base text-body">
            A confirmation test is suggested once one condition passes {Math.round(CONFIRM_THRESHOLD * 100)}%. The leader is at <span className="num font-semibold text-ink">{(decision.top.p * 100).toFixed(1)}%</span>.
          </p>
        )}
      </div>
    </div>
  );
}

export function NextQuestionPanel({ question, onAnswer }: { question: NextQuestion | null; onAnswer?: (s: SymptomId, st: SymptomState) => void }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
        <QuestionIcon size={22} className="text-accent" />
        Best next question
      </h3>
      {question ? (
        <>
          <p className="mt-2 text-base text-ink">
            Ask about <SymptomHint id={question.symptom} />: it appears in <span className="num font-semibold">{Math.round(question.pFirst * 100)}%</span> of <DiseaseHint id={question.first} /> cases but only{" "}
            <span className="num font-semibold">{Math.round(question.pSecond * 100)}%</span> of <DiseaseHint id={question.second} /> cases.
          </p>
          {onAnswer && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onAnswer(question.symptom, "present")}>Mark present</Button>
              <Button size="sm" variant="secondary" onClick={() => onAnswer(question.symptom, "absent")}>Mark absent</Button>
            </div>
          )}
        </>
      ) : (
        <p className="mt-2 text-base text-body">Every symptom has an answer, so there is nothing left to ask.</p>
      )}
    </div>
  );
}
