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
  const bandColors =
    analysis.readinessBand === "Ready to Quote"
      ? { bg: "#dcfce7", text: "#166534", border: "#16a34a" }
      : analysis.readinessBand === "Clarify First"
      ? { bg: "#fef3c7", text: "#92400e", border: "#d97706" }
      : { bg: "#fee2e2", text: "#991b1b", border: "#dc2626" };

  return (
    <article className="print-only text-slate-900 text-[9.5pt] leading-relaxed">
      {/* Classic Executive Header Banner */}
      <div
        style={{
          borderTop: "4px solid #0f172a",
          borderBottom: "2px solid #1e3a8a",
          paddingTop: "10px",
          paddingBottom: "10px",
          marginBottom: "14px",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div
              style={{
                fontSize: "7.8pt",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#1d4ed8",
              }}
            >
              BriefReady &bull; Zero-Assumption Scope &amp; Brief Audit
            </div>
            <h2
              style={{
                fontSize: "18pt",
                fontWeight: 700,
                color: "#0f172a",
                marginTop: "2px",
              }}
            >
              Project Brief &amp; Client Clarification Packet
            </h2>
          </div>
          <div
            style={{
              backgroundColor: bandColors.bg,
              color: bandColors.text,
              border: `1.5px solid ${bandColors.border}`,
              padding: "4px 11px",
              borderRadius: "999px",
              fontSize: "8.5pt",
              fontWeight: 700,
              whiteSpace: "nowrap",
            }}
          >
            Readiness: {analysis.readinessScore}% &mdash; {analysis.readinessBand}
          </div>
        </div>

        <div
          className="grid grid-cols-3 gap-3 mt-3 rounded-md px-3 py-2 text-[8.5pt]"
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #cbd5e1",
          }}
        >
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Project Lens
            </span>
            <span className="font-semibold capitalize text-slate-900">
              {(analysis.archetype ?? "general").replace(/_/g, " ")}
            </span>
          </div>
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Open Questions
            </span>
            <span className="font-semibold text-slate-900">
              {questions.length} items
            </span>
          </div>
          <div>
            <span className="block text-[7pt] uppercase tracking-wider text-slate-500 font-bold">
              Generated
            </span>
            <span className="font-semibold text-slate-900">
              {new Date().toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>

      {/* 1. Project Goal */}
      <section className="mb-4 break-inside-avoid">
        <h3
          style={{
            fontSize: "9pt",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: "#0f172a",
            borderBottom: "1.5px solid #cbd5e1",
            paddingBottom: "3px",
            marginBottom: "6px",
          }}
        >
          1. Project Goal
        </h3>
        <p
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderLeft: "3.5px solid #1d4ed8",
            borderRadius: "0 6px 6px 0",
            padding: "8px 11px",
            color: "#1e293b",
          }}
        >
          {compiledBrief.projectGoal}
        </p>
      </section>

      {/* 2. Deliverables & 3. Functional Requirements */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <section className="break-inside-avoid">
          <h3
            style={{
              fontSize: "9pt",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "#0f172a",
              borderBottom: "1.5px solid #cbd5e1",
              paddingBottom: "3px",
              marginBottom: "6px",
            }}
          >
            2. Deliverables Checklist
          </h3>
          <ul className="space-y-1.5">
            {compiledBrief.deliverablesChecklist.map((d) => {
              const confirmed = d.status === "confirmed" || Boolean(d.userConfirmed);
              return (
                <li
                  key={d.id}
                  className="flex items-start justify-between gap-2 rounded px-2.5 py-1.5"
                  style={{
                    border: "1px solid #cbd5e1",
                    borderLeft: `3px solid ${confirmed ? "#16a34a" : "#d97706"}`,
                    backgroundColor: "#ffffff",
                  }}
                >
                  <span className="text-slate-900">
                    {confirmed ? "[✓]" : "[ ]"} {d.item}
                  </span>
                  <span
                    style={{
                      fontSize: "7.2pt",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: d.userConfirmed
                        ? "#1d4ed8"
                        : confirmed
                        ? "#166534"
                        : "#92400e",
                      flexShrink: 0,
                    }}
                  >
                    {d.userConfirmed ? "User-Confirmed" : d.status}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="break-inside-avoid">
          <h3
            style={{
              fontSize: "9pt",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "#0f172a",
              borderBottom: "1.5px solid #cbd5e1",
              paddingBottom: "3px",
              marginBottom: "6px",
            }}
          >
            3. Functional Requirements
          </h3>
          <ul
            className="list-disc pl-4 space-y-1 rounded p-2.5"
            style={{
              border: "1px solid #cbd5e1",
              backgroundColor: "#f8fafc",
            }}
          >
            {compiledBrief.functionalRequirements.map((req, idx) => (
              <li key={idx} className="text-slate-800">
                {req}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Timeline, Constraints, DoD */}
      <section className="grid grid-cols-3 gap-3 mb-4 break-inside-avoid">
        {[
          ["Timeline & Milestones", compiledBrief.timelineMilestones],
          ["Constraints & Ownership", compiledBrief.constraintsOwnership],
          ["Definition of Done", compiledBrief.definitionOfDone],
        ].map(([title, value]) => {
          const isTbc = value.trim().toLowerCase() === "to be confirmed";
          return (
            <div
              key={title}
              className="rounded p-2.5"
              style={{
                border: "1px solid #cbd5e1",
                borderTop: `3px solid ${isTbc ? "#dc2626" : "#0f172a"}`,
                backgroundColor: "#ffffff",
              }}
            >
              <h4 className="text-[7.8pt] font-bold uppercase text-slate-600 mb-1">
                {title}
              </h4>
              <p
                style={{
                  color: isTbc ? "#991b1b" : "#0f172a",
                  fontWeight: isTbc ? 600 : 400,
                }}
              >
                {value}
              </p>
            </div>
          );
        })}
      </section>

      {/* 4. Prioritised Client Questions */}
      <section className="mb-4">
        <h3
          style={{
            fontSize: "9pt",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: "#0f172a",
            borderBottom: "1.5px solid #cbd5e1",
            paddingBottom: "3px",
            marginBottom: "7px",
          }}
        >
          4. Prioritised Client Questions ({questions.length})
        </h3>
        {questions.length === 0 ? (
          <p className="text-emerald-800 font-medium">
            All core dimensions confirmed. No open questions remain.
          </p>
        ) : (
          <div className="space-y-2">
            {questions.map((q, idx) => {
              const prioAccent =
                q.priority === "P0"
                  ? { border: "#dc2626", bg: "#fee2e2", text: "#991b1b" }
                  : q.priority === "P1"
                  ? { border: "#d97706", bg: "#fef3c7", text: "#92400e" }
                  : { border: "#64748b", bg: "#f1f5f9", text: "#334155" };

              return (
                <div
                  key={q.id}
                  className="break-inside-avoid rounded px-3 py-2"
                  style={{
                    border: "1px solid #cbd5e1",
                    borderLeft: `3.5px solid ${prioAccent.border}`,
                    backgroundColor: "#ffffff",
                  }}
                >
                  <div className="font-semibold text-slate-900">
                    <span
                      style={{
                        display: "inline-block",
                        backgroundColor: prioAccent.bg,
                        color: prioAccent.text,
                        border: `1px solid ${prioAccent.border}`,
                        padding: "0px 6px",
                        borderRadius: "4px",
                        fontSize: "7.5pt",
                        fontWeight: 700,
                        marginRight: "6px",
                      }}
                    >
                      {q.priority}
                    </span>
                    {idx + 1}. {q.question}
                  </div>
                  <div className="text-[8pt] text-slate-500 mt-0.5">
                    Why it matters: {q.reason}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Original Client Request & Follow-ups */}
      <section className="break-inside-avoid border-t border-slate-300 pt-3">
        <h3
          style={{
            fontSize: "9pt",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            color: "#0f172a",
            marginBottom: "6px",
          }}
        >
          5. Original Client Request (Immutable Source)
        </h3>
        <p
          className="whitespace-pre-wrap rounded p-2.5 text-[8.5pt] text-slate-700"
          style={{
            backgroundColor: "#f8fafc",
            border: "1px solid #cbd5e1",
          }}
        >
          {analysis.rawText}
        </p>
        {(analysis.followUpTexts ?? []).map((reply, idx) => (
          <div
            key={idx}
            className="mt-2 rounded p-2.5 text-[8.5pt] text-slate-700"
            style={{
              backgroundColor: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderLeft: "3.5px solid #2563eb",
            }}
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
