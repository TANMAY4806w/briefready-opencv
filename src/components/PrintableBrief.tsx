"use client";

import React from "react";
import type {
  AnalyzeResponse,
  CompiledBriefData,
  RawClientQuestion,
} from "@/types/brief";

interface PrintableBriefProps {
  analysis: AnalyzeResponse;
  compiledBrief: CompiledBriefData;
  questions: RawClientQuestion[];
}

export function PrintableBrief({
  analysis,
  compiledBrief,
  questions,
}: PrintableBriefProps) {
  const bandStyle =
    analysis.readinessBand === "Ready to Quote"
      ? "background:#dcfce7;color:#166534;border:1px solid #86efac;"
      : analysis.readinessBand === "Clarify First"
      ? "background:#fef3c7;color:#92400e;border:1px solid #fcd34d;"
      : "background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;";

  return (
    <article className="print-only text-slate-900 text-[9.5pt] leading-relaxed">
      {/* Header Banner */}
      <div className="border-b-2 border-slate-900 pb-3 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[8pt] font-bold uppercase tracking-widest text-blue-700">
              BriefReady &bull; Zero-Assumption Scope &amp; Brief Audit
            </div>
            <h2 className="text-[18pt] font-bold text-slate-900 mt-0.5">
              Project Brief &amp; Client Clarification Packet
            </h2>
          </div>
          <div
            style={{
              padding: "4px 10px",
              borderRadius: "999px",
              fontSize: "8.5pt",
              fontWeight: 700,
              whiteSpace: "nowrap",
              ...Object.fromEntries(
                bandStyle
                  .split(";")
                  .filter(Boolean)
                  .map((s) => {
                    const [k, v] = s.split(":");
                    return [
                      k.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
                      v.trim(),
                    ];
                  })
              ),
            }}
          >
            Readiness: {analysis.readinessScore}% &mdash; {analysis.readinessBand}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[8.5pt]">
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Project Lens
            </span>
            <span className="font-semibold capitalize">
              {(analysis.archetype ?? "general").replace(/_/g, " ")}
            </span>
          </div>
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Open Questions
            </span>
            <span className="font-semibold">{questions.length} items</span>
          </div>
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Generated
            </span>
            <span className="font-semibold">
              {new Date().toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* Project Goal */}
      <section className="mb-4 break-inside-avoid">
        <h3 className="text-[9pt] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-1.5">
          1. Project Goal
        </h3>
        <p className="rounded border border-slate-200 bg-slate-50/70 px-3 py-2">
          {compiledBrief.projectGoal}
        </p>
      </section>

      {/* Deliverables & Functional Requirements */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <section className="break-inside-avoid">
          <h3 className="text-[9pt] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-1.5">
            2. Deliverables Checklist
          </h3>
          <ul className="space-y-1.5">
            {compiledBrief.deliverablesChecklist.map((d) => {
              const confirmed = d.status === "confirmed" || Boolean(d.userConfirmed);
              return (
                <li
                  key={d.id}
                  className="flex items-start justify-between gap-2 rounded border border-slate-200 px-2.5 py-1.5"
                >
                  <span>
                    {confirmed ? "[✓]" : "[ ]"} {d.item}
                  </span>
                  <span className="text-[7.5pt] font-bold uppercase text-slate-500 shrink-0">
                    {d.userConfirmed ? "User-Confirmed" : d.status}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="break-inside-avoid">
          <h3 className="text-[9pt] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-1.5">
            3. Functional Requirements
          </h3>
          <ul className="list-disc pl-4 space-y-1">
            {compiledBrief.functionalRequirements.map((req, idx) => (
              <li key={idx}>{req}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Timeline, Constraints, DoD */}
      <section className="grid grid-cols-3 gap-3 mb-4 break-inside-avoid">
        <div className="rounded border border-slate-200 p-2.5">
          <h4 className="text-[8pt] font-bold uppercase text-slate-500 mb-1">
            Timeline &amp; Milestones
          </h4>
          <p>{compiledBrief.timelineMilestones}</p>
        </div>
        <div className="rounded border border-slate-200 p-2.5">
          <h4 className="text-[8pt] font-bold uppercase text-slate-500 mb-1">
            Constraints &amp; Ownership
          </h4>
          <p>{compiledBrief.constraintsOwnership}</p>
        </div>
        <div className="rounded border border-slate-200 p-2.5">
          <h4 className="text-[8pt] font-bold uppercase text-slate-500 mb-1">
            Definition of Done
          </h4>
          <p>{compiledBrief.definitionOfDone}</p>
        </div>
      </section>

      {/* Prioritised Client Questions (each card break-inside-avoid for clean multi-page flow) */}
      <section className="mb-4">
        <h3 className="text-[9pt] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1 mb-2">
          4. Prioritised Client Questions ({questions.length})
        </h3>
        {questions.length === 0 ? (
          <p className="text-emerald-800 font-medium">
            All core dimensions confirmed. No open questions remain.
          </p>
        ) : (
          <div className="space-y-2">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="break-inside-avoid rounded border border-slate-200 px-3 py-2 bg-white"
              >
                <div className="font-semibold text-slate-900">
                  <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[7.5pt] font-bold mr-1.5">
                    {q.priority}
                  </span>
                  {idx + 1}. {q.question}
                </div>
                <div className="text-[8pt] text-slate-500 mt-0.5">
                  Why it matters: {q.reason}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Original Client Request & Follow-ups */}
      <section className="break-inside-avoid border-t border-slate-300 pt-3">
        <h3 className="text-[9pt] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
          5. Original Client Request (Immutable Source)
        </h3>
        <p className="whitespace-pre-wrap rounded border border-slate-200 bg-slate-50 p-2.5 text-[8.5pt] text-slate-700">
          {analysis.rawText}
        </p>
        {(analysis.followUpTexts ?? []).map((reply, idx) => (
          <div
            key={idx}
            className="mt-2 rounded border border-blue-200 bg-blue-50/40 p-2.5 text-[8.5pt] text-slate-700"
          >
            <strong className="text-[7.5pt] uppercase text-blue-800 block mb-0.5">
              Client Follow-up Reply #{idx + 1}
            </strong>
            <span className="whitespace-pre-wrap">{reply}</span>
          </div>
        ))}
      </section>
    </article>
  );
}
