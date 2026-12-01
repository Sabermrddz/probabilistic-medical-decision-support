"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Collapsible } from "@/components/ui/Collapsible";
import { CopyIcon, DownloadIcon, FileIcon } from "@/components/icons";
import { downloadText } from "@/lib/exportFile";
import { METHOD_LABEL } from "@/lib/ids";
import { traceToMarkdown, type InferenceResult } from "@/lib/inference";
import { EnumerationStep, Step1, Step2, Step3, Step4, Step5 } from "./MathTables";

function MathBody({ result }: { result: InferenceResult }) {
  const trace = result.trace;
  const bn = trace.method === "bayesian-network";
  return (
    <div className="space-y-4">
      <Step1 trace={trace} />
      <Step2 trace={trace} />
      {bn ? (
        <>
          <Step3 trace={trace} />
          <EnumerationStep trace={trace} />
          <Step4 trace={trace} n={4} />
          <Step5 rows={trace.step5} n={5} />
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
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  /** Used in file names. */
  slug?: string;
}

/** Collapsible, copyable, downloadable list of every operation behind the posterior. */
export function MathBreakdown({ result, open, onOpenChange, slug = "diagnosis" }: Props) {
  const [copied, setCopied] = useState(false);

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
      title="Math breakdown"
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
      <MathBody result={result} />
    </Collapsible>
  );
}
