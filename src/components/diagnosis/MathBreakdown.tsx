"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Collapsible } from "@/components/ui/Collapsible";
import { CopyIcon, DownloadIcon, FileIcon } from "@/components/icons";
import { downloadText } from "@/lib/exportFile";
import { METHOD_LABEL, type Method } from "@/lib/ids";
import { traceToMarkdown, type InferenceResult } from "@/lib/inference";
import { EnumerationStep, Step1, Step2, Step3, Step4, Step5 } from "./MathTables";
import { MethodToggle } from "./MethodToggle";

function MathBody({ result, onMethodChange }: { result: InferenceResult; onMethodChange?: (m: Method) => void }) {
  const trace = result.trace;
  const bn = trace.method === "bayesian-network";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-mist px-4 py-3">
        <p className="text-sm text-body">
          <span className="font-semibold text-ink">{METHOD_LABEL[trace.method]} details:</span>{" "}
          {bn
            ? "6 steps — risk factors form parent CPTs, unknown factors are enumerated across population weights, and joint rows are summed out."
            : "5 steps — known risk factors scale the prior directly, unknown factors are skipped, and symptom likelihoods multiply independently."}
        </p>
        {onMethodChange && <MethodToggle size="sm" value={result.method} onChange={onMethodChange} />}
      </div>

      <Step1 trace={trace} />
      <Step2 trace={trace} />
      {bn ? (
        <>
          <Step3 trace={trace} />
          <EnumerationStep trace={trace} n={4} />
          <Step4 trace={trace} n={5} />
          <Step5 rows={trace.step5} n={6} />
        </>
      ) : (
        <>
          <Step3 trace={trace} />
          <Step4 trace={trace} n={4} />
          <Step5 rows={trace.step5} n={5} />
        </>
      )}
    </div>
  );
}

interface Props {
  result: InferenceResult;
  onMethodChange?: (m: Method) => void;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  /** Used in file names. */
  slug?: string;
}

/** Collapsible, copyable, downloadable list of every operation behind the posterior. */
export function MathBreakdown({ result, onMethodChange, open, onOpenChange, slug = "diagnosis" }: Props) {
  const [copied, setCopied] = useState(false);
  const bn = result.method === "bayesian-network";

  async function copy() {
    const text = traceToMarkdown(result.trace);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      downloadText(`medibayes-${slug}-math.md`, text, "text/markdown");
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <Collapsible
      title={
        <span className="flex flex-wrap items-center gap-2.5">
          <span>Math breakdown</span>
          <span
            className="rounded-full px-2.5 py-0.5 font-sans text-xs font-bold text-white"
            style={{ backgroundColor: bn ? "#4F46E5" : "#2563EB" }}
          >
            {METHOD_LABEL[result.method]}
          </span>
        </span>
      }
      subtitle={`Every operation behind the ${METHOD_LABEL[result.method]} result, with this patient's numbers`}
      open={open}
      onOpenChange={onOpenChange}
      actions={
        <div className="flex flex-wrap gap-2" data-export-skip="">
          <Button variant="secondary" size="sm" icon={<CopyIcon size={18} />} iconPosition="left" success={copied} onClick={copy} magnetic={false}>
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button variant="secondary" size="sm" icon={<FileIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => downloadText(`medibayes-${slug}-math.md`, traceToMarkdown(result.trace), "text/markdown")}>
            .md
          </Button>
          <Button variant="secondary" size="sm" icon={<DownloadIcon size={18} />} iconPosition="left" magnetic={false} onClick={() => downloadText(`medibayes-${slug}-math.json`, JSON.stringify(result.trace, null, 1), "application/json")}>
            .json
          </Button>
        </div>
      }
    >
      <MathBody result={result} onMethodChange={onMethodChange} />
    </Collapsible>
  );
}
