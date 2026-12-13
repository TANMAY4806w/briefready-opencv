"use client";

import React, { useState } from "react";
import { Check, Copy, Download, History, Printer, RotateCcw } from "lucide-react";
import type { AnalyzeResponse, CompiledBriefData, RawClientQuestion } from "@/types/brief";

interface ExportBarProps {
  analysis: AnalyzeResponse;
  compiledBrief: CompiledBriefData;
  questions: RawClientQuestion[];
  history: AnalyzeResponse[];
  onSelectHistory: (item: AnalyzeResponse) => void;
  onReset: () => void;
}

export function formatBriefAsMarkdown(
  analysis: AnalyzeResponse,
  brief: CompiledBriefData,
  questions: RawClientQuestion[]
): string {
  const checklistLines = brief.deliverablesChecklist
    .map(
      (d) =>
        `- [${d.status === "confirmed" || d.userConfirmed ? "x" : " "}] ${d.item} (${
          d.userConfirmed ? "User-Confirmed" : d.status.toUpperCase()
        })`
    )
    .join("\n");

  const reqLines = brief.functionalRequirements.map((r) => `- ${r}`).join("\n");
  const qLines = questions
    .map((q) => `- **[${q.priority}]** ${q.question} _(${q.reason})_`)
    .join("\n");

  return `# Project Brief (BriefReady)
**Scope Readiness:** ${analysis.readinessScore}% (${analysis.readinessBand})

## Project Goal
${brief.projectGoal}

## Deliverables Checklist
${checklistLines}

## Functional Requirements
${reqLines}

## Timeline & Milestones
${brief.timelineMilestones}

## Constraints & Content Ownership
${brief.constraintsOwnership}

## Definition of Done
${brief.definitionOfDone}

## Prioritised Client Questions
${qLines}

---
### Original Client Request
> ${analysis.rawText.replace(/\n/g, "\n> ")}
`;
}

export function buildBriefFilename(
  projectGoal: string,
  rawText: string,
  readinessScore: number
): string {
  const source =
    projectGoal && projectGoal.trim().toLowerCase() !== "to be confirmed"
      ? projectGoal
      : rawText;
  const slug = source
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join("_");
  return `BriefReady_${slug || "Scope_Brief"}_${readinessScore}pct`;
}

export function ExportBar({
  analysis,
  compiledBrief,
  questions,
  history,
  onSelectHistory,
  onReset,
}: ExportBarProps) {
  const [copiedBrief, setCopiedBrief] = useState(false);

  const handleCopyBrief = async () => {
    const md = formatBriefAsMarkdown(analysis, compiledBrief, questions);
    await navigator.clipboard.writeText(md);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2000);
  };

  const handleDownloadMd = () => {
    const md = formatBriefAsMarkdown(analysis, compiledBrief, questions);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${buildBriefFilename(
      compiledBrief.projectGoal,
      analysis.rawText,
      analysis.readinessScore
    )}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    const prevTitle = document.title;
    document.title = buildBriefFilename(
      compiledBrief.projectGoal,
      analysis.rawText,
      analysis.readinessScore
    );
    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 1500);
  };

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
        >
          {copiedBrief ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Copied Brief!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Full Brief
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleDownloadMd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export .md
        </button>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print / Save PDF
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          New Brief
        </button>
      </div>

      {history.length > 1 && (
        <div className="flex items-center gap-2">
          <History className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <label htmlFor="draft-history" className="text-xs font-medium text-slate-600">
            Recent Drafts:
          </label>
          <select
            id="draft-history"
            value={analysis.requestId}
            onChange={(e) => {
              const found = history.find((h) => h.requestId === e.target.value);
              if (found) onSelectHistory(found);
            }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {history.map((h) => (
              <option key={h.requestId} value={h.requestId}>
                {h.rawText.slice(0, 36)}... ({h.readinessScore}%)
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
