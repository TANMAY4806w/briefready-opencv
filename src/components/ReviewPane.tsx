"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Loader2,
  MessageSquarePlus,
  Plus,
  Quote,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AnalyzeResponse,
  CompiledBriefData,
  EditedFieldsMap,
  RawClientQuestion,
  VerifiedItem,
} from "@/types/brief";
import {
  formatClientQuestions,
  type QuestionTone,
} from "@/lib/export/formatQuestions";

interface ReviewPaneProps {
  analysis: AnalyzeResponse;
  compiledBrief: CompiledBriefData;
  questions: RawClientQuestion[];
  editedFields: EditedFieldsMap;
  activeItemId: string | null;
  resolvingFollowUp: boolean;
  onSelectItem: (itemId: string | null) => void;
  onUpdateBrief: (updated: CompiledBriefData, fieldKey?: string) => void;
  onUpdateQuestions: (updated: RawClientQuestion[]) => void;
  onResolveInline: (itemId: string, resolutionText: string) => void;
  onApplyFollowUp: (followUpText: string) => Promise<boolean>;
}

type TabKey = "triage" | "brief" | "questions";

const DIMENSION_TITLES: Record<VerifiedItem["dimension"], string> = {
  deliverables: "Deliverables",
  features: "Features",
  timeline: "Timeline",
  constraints_budget: "Budget & Constraints",
  content_ownership: "Content Ownership",
  definition_of_done: "Definition of Done",
};

export function ReviewPane({
  analysis,
  compiledBrief,
  questions,
  editedFields,
  activeItemId,
  resolvingFollowUp,
  onSelectItem,
  onUpdateBrief,
  onUpdateQuestions,
  onResolveInline,
  onApplyFollowUp,
}: ReviewPaneProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("triage");
  const [copiedQuestions, setCopiedQuestions] = useState(false);
  const [questionTone, setQuestionTone] = useState<QuestionTone>("friendly");

  // Inline resolution state
  const [resolvingItemId, setResolvingItemId] = useState<string | null>(null);
  const [inlineAnswer, setInlineAnswer] = useState("");

  // Follow-up reply drawer state
  const [showFollowUpBox, setShowFollowUpBox] = useState(false);
  const [followUpText, setFollowUpText] = useState("");
  const [followUpError, setFollowUpError] = useState<string | null>(null);

  const confirmedCount = analysis.items.filter((i) => i.status === "confirmed").length;
  const unclearCount = analysis.items.filter((i) => i.status === "unclear").length;
  const missingCount = analysis.items.filter((i) => i.status === "missing").length;

  const bandColor =
    analysis.readinessBand === "Ready to Quote"
      ? "bg-emerald-100 text-emerald-900 border-emerald-300"
      : analysis.readinessBand === "Clarify First"
      ? "bg-amber-100 text-amber-900 border-amber-300"
      : "bg-rose-100 text-rose-900 border-rose-300";

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: TabKey) => {
    const order: TabKey[] = ["triage", "brief", "questions"];
    const idx = order.indexOf(current);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveTab(order[(idx + 1) % order.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveTab(order[(idx - 1 + order.length) % order.length]);
    }
  };

  const handleCopyQuestions = async () => {
    const text = formatClientQuestions(questions, questionTone);
    await navigator.clipboard.writeText(text);
    setCopiedQuestions(true);
    setTimeout(() => setCopiedQuestions(false), 2000);
  };

  const handleFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFollowUpError(null);
    if (followUpText.trim().length < 5) {
      setFollowUpError("Please paste at least 5 characters from the client's reply.");
      return;
    }
    const ok = await onApplyFollowUp(followUpText);
    if (ok) {
      setFollowUpText("");
      setShowFollowUpBox(false);
    }
  };

  return (
    <section
      aria-labelledby="review-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Top Readiness & Provider Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 rounded-t-xl">
        <div className="flex items-center gap-2.5">
          <h2
            id="review-pane-heading"
            className="text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Verified Brief &amp; Triage
          </h2>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold transition-all ${bandColor}`}
          >
            Readiness: {analysis.readinessScore}% &mdash; {analysis.readinessBand}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFollowUpBox((v) => !v)}
            aria-expanded={showFollowUpBox}
            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Paste Client Reply
          </button>
          <span className="text-xs text-slate-500">
            <strong className="uppercase">{analysis.providerUsed}</strong> ({analysis.latencyMs}ms)
          </span>
        </div>
      </div>

      {/* Collapsible Follow-up Client Reply Drawer */}
      {showFollowUpBox && (
        <form
          onSubmit={handleFollowUpSubmit}
          className="border-b border-blue-200 bg-blue-50/40 px-4 py-3 space-y-2"
        >
          <label
            htmlFor="client-followup-input"
            className="block text-xs font-bold text-slate-800"
          >
            Paste Client Follow-Up Reply (Live Re-Scoring &mdash; preserves your manual edits)
          </label>
          <textarea
            id="client-followup-input"
            rows={2}
            value={followUpText}
            onChange={(e) => setFollowUpText(e.target.value)}
            placeholder="e.g., Target launch is 20th Dec, budget is $1,500 fixed, and we will provide all photos and copy."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          />
          {followUpError && (
            <p role="alert" className="text-xs font-medium text-rose-700">
              {followUpError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setFollowUpText(
                  "Target launch is 20th Dec, budget is $1,200, and our marketing lead will provide all photos and copy."
                );
                setFollowUpError(null);
              }}
              className="rounded border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
            >
              Try sample reply
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFollowUpBox(false)}
                className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resolvingFollowUp}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {resolvingFollowUp ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Merging &amp; Re-Scoring...
                  </>
                ) : (
                  "Apply Reply & Re-Score"
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Brief review sections"
        className="flex border-b border-slate-200 bg-white px-3 pt-2 gap-1"
      >
        <button
          type="button"
          role="tab"
          id="tab-triage"
          aria-selected={activeTab === "triage"}
          aria-controls="panel-triage"
          tabIndex={activeTab === "triage" ? 0 : -1}
          onClick={() => setActiveTab("triage")}
          onKeyDown={(e) => handleTabKeyDown(e, "triage")}
          className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer ${
            activeTab === "triage"
              ? "border-blue-600 text-blue-700 bg-blue-50/50"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Triage &amp; Quotes ({confirmedCount}/{unclearCount}/{missingCount})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-brief"
          aria-selected={activeTab === "brief"}
          aria-controls="panel-brief"
          tabIndex={activeTab === "brief" ? 0 : -1}
          onClick={() => setActiveTab("brief")}
          onKeyDown={(e) => handleTabKeyDown(e, "brief")}
          className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer ${
            activeTab === "brief"
              ? "border-blue-600 text-blue-700 bg-blue-50/50"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Editable Brief &amp; Checklist
        </button>

        <button
          type="button"
          role="tab"
          id="tab-questions"
          aria-selected={activeTab === "questions"}
          aria-controls="panel-questions"
          tabIndex={activeTab === "questions" ? 0 : -1}
          onClick={() => setActiveTab("questions")}
          onKeyDown={(e) => handleTabKeyDown(e, "questions")}
          className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors cursor-pointer ${
            activeTab === "questions"
              ? "border-blue-600 text-blue-700 bg-blue-50/50"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          Client Questions ({questions.length})
        </button>
      </div>

      {/* Panel Content */}
      <div className="p-4 max-h-[500px] overflow-y-auto">
        {activeTab === "triage" && (
          <div id="panel-triage" role="tabpanel" aria-labelledby="tab-triage" className="space-y-2.5">
            <p className="text-xs text-slate-500">
              Click any card to highlight its quote on the left, or click <strong>Resolve</strong> to confirm an unclear/missing item inline.
            </p>
            {analysis.items.map((item) => {
              const isSelected = activeItemId === item.id;
              const isResolving = resolvingItemId === item.id;

              const statusBadge =
                item.status === "confirmed" ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {item.userConfirmed ? "USER-CONFIRMED" : "CONFIRMED"}
                  </span>
                ) : item.status === "unclear" ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    UNCLEAR
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-900">
                    <XCircle className="h-3 w-3" aria-hidden="true" />
                    MISSING &rarr; TBC
                  </span>
                );

              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3 transition-all ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/40 ring-1 ring-blue-600"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectItem(isSelected ? null : item.id)}
                      className="text-left flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
                    >
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {DIMENSION_TITLES[item.dimension]}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.label}
                      </h3>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.status !== "confirmed" && (
                        <button
                          type="button"
                          onClick={() => {
                            setResolvingItemId(isResolving ? null : item.id);
                            setInlineAnswer("");
                          }}
                          className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {isResolving ? "Close" : "Resolve"}
                        </button>
                      )}
                      {statusBadge}
                    </div>
                  </div>

                  <p className="mt-1 text-xs text-slate-700">{item.detail}</p>

                  {item.verbatimQuote && (
                    <div className="mt-2 flex items-start gap-1.5 rounded bg-slate-50 px-2 py-1 text-xs text-slate-600 border border-slate-100">
                      <Quote className="h-3 w-3 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>
                        &ldquo;{item.verbatimQuote}&rdquo;
                        {item.startOffset !== null && (
                          <span className="ml-1.5 text-[11px] text-slate-400">
                            [chars {item.startOffset}&ndash;{item.endOffset}]
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {item.reason && (
                    <p className="mt-1.5 text-[11px] text-slate-500">{item.reason}</p>
                  )}

                  {isResolving && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (inlineAnswer.trim().length < 2) return;
                        onResolveInline(item.id, inlineAnswer);
                        setResolvingItemId(null);
                        setInlineAnswer("");
                      }}
                      className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2"
                    >
                      <input
                        type="text"
                        aria-label={`Resolution for ${item.label}`}
                        value={inlineAnswer}
                        onChange={(e) => setInlineAnswer(e.target.value)}
                        placeholder="Enter confirmed answer from client..."
                        className="flex-1 rounded border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                      />
                      <button
                        type="submit"
                        className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "brief" && (
          <div id="panel-brief" role="tabpanel" aria-labelledby="tab-brief" className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="brief-goal" className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Project Goal
                </label>
                {editedFields.projectGoal && (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                    User-Confirmed
                  </span>
                )}
              </div>
              <textarea
                id="brief-goal"
                rows={2}
                value={compiledBrief.projectGoal}
                onChange={(e) =>
                  onUpdateBrief({ ...compiledBrief, projectGoal: e.target.value }, "projectGoal")
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Deliverables Checklist (Editable)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBrief({
                      ...compiledBrief,
                      deliverablesChecklist: [
                        ...compiledBrief.deliverablesChecklist,
                        {
                          id: `del-${Date.now()}`,
                          item: "New deliverable",
                          status: "confirmed",
                          userConfirmed: true,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add Item
                </button>
              </div>
              <div className="space-y-2">
                {compiledBrief.deliverablesChecklist.map((del, idx) => (
                  <div
                    key={del.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 bg-slate-50/50"
                  >
                    <input
                      type="checkbox"
                      id={`del-chk-${del.id}`}
                      checked={del.status === "confirmed" || Boolean(del.userConfirmed)}
                      onChange={(e) => {
                        const next = [...compiledBrief.deliverablesChecklist];
                        next[idx] = {
                          ...del,
                          status: e.target.checked ? "confirmed" : "unclear",
                          userConfirmed: true,
                        };
                        onUpdateBrief({ ...compiledBrief, deliverablesChecklist: next });
                      }}
                      className="h-4 w-4 shrink-0 accent-blue-600"
                    />
                    <input
                      type="text"
                      aria-label={`Deliverable ${idx + 1}`}
                      value={del.item}
                      onChange={(e) => {
                        const next = [...compiledBrief.deliverablesChecklist];
                        next[idx] = {
                          ...del,
                          item: e.target.value,
                          userConfirmed: true,
                        };
                        onUpdateBrief({ ...compiledBrief, deliverablesChecklist: next });
                      }}
                      className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 focus:outline-none"
                    />
                    {del.userConfirmed ? (
                      <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                        User-Confirmed
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] font-semibold uppercase text-slate-500">
                        {del.status}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove deliverable ${idx + 1}`}
                      onClick={() => {
                        const next = compiledBrief.deliverablesChecklist.filter(
                          (_, i) => i !== idx
                        );
                        onUpdateBrief({ ...compiledBrief, deliverablesChecklist: next });
                      }}
                      className="shrink-0 text-slate-400 hover:text-rose-600 cursor-pointer p-0.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Functional Requirements (Editable)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBrief(
                      {
                        ...compiledBrief,
                        functionalRequirements: [
                          ...compiledBrief.functionalRequirements,
                          "New requirement",
                        ],
                      },
                      "functionalRequirements"
                    )
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add Req
                </button>
              </div>
              <div className="space-y-1.5">
                {compiledBrief.functionalRequirements.map((req, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Functional requirement ${idx + 1}`}
                      value={req}
                      onChange={(e) => {
                        const next = [...compiledBrief.functionalRequirements];
                        next[idx] = e.target.value;
                        onUpdateBrief(
                          { ...compiledBrief, functionalRequirements: next },
                          "functionalRequirements"
                        );
                      }}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                    />
                    <button
                      type="button"
                      aria-label={`Remove requirement ${idx + 1}`}
                      onClick={() => {
                        const next = compiledBrief.functionalRequirements.filter(
                          (_, i) => i !== idx
                        );
                        onUpdateBrief(
                          {
                            ...compiledBrief,
                            functionalRequirements:
                              next.length > 0 ? next : ["To be confirmed"],
                          },
                          "functionalRequirements"
                        );
                      }}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {(
                [
                  ["timelineMilestones", "Timeline & Milestones"],
                  ["constraintsOwnership", "Constraints & Content Ownership"],
                  ["definitionOfDone", "Definition of Done"],
                ] as const
              ).map(([fieldKey, title]) => (
                <div key={fieldKey}>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={`brief-${fieldKey}`}
                      className="text-xs font-bold uppercase tracking-wide text-slate-600"
                    >
                      {title}
                    </label>
                    {editedFields[fieldKey] && (
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                        User-Confirmed
                      </span>
                    )}
                  </div>
                  <input
                    id={`brief-${fieldKey}`}
                    type="text"
                    value={compiledBrief[fieldKey]}
                    onChange={(e) =>
                      onUpdateBrief({ ...compiledBrief, [fieldKey]: e.target.value }, fieldKey)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "questions" && (
          <div id="panel-questions" role="tabpanel" aria-labelledby="tab-questions" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Question message tone">
                <span className="text-xs font-medium text-slate-500">Tone:</span>
                {(["concise", "friendly", "formal"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={questionTone === t}
                    onClick={() => setQuestionTone(t)}
                    className={`rounded px-2 py-0.5 text-xs font-medium capitalize cursor-pointer border ${
                      questionTone === t
                        ? "border-blue-600 bg-blue-50 text-blue-700 font-semibold"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuestions([
                      ...questions,
                      {
                        id: `q-custom-${Date.now()}`,
                        priority: "P1",
                        dimension: "deliverables",
                        question: "New clarification question",
                        reason: "Added manually by builder.",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
                >
                  {copiedQuestions ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied Questions!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy All Questions
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wide text-blue-800 mb-1">
                Ready-to-Send Preview ({questionTone})
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed">
                {formatClientQuestions(questions, questionTone)}
              </pre>
            </div>

            {questions.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                All core dimensions are confirmed! No open clarification questions remain.
              </div>
            ) : (
              questions.map((q, idx) => {
                const prioColor =
                  q.priority === "P0"
                    ? "bg-rose-100 text-rose-900 border-rose-200"
                    : q.priority === "P1"
                    ? "bg-amber-100 text-amber-900 border-amber-200"
                    : "bg-slate-100 text-slate-700 border-slate-200";

                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-slate-200 p-3 bg-white space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-bold ${prioColor}`}
                      >
                        <HelpCircle className="h-3 w-3" aria-hidden="true" />
                        {q.priority} &bull; {DIMENSION_TITLES[q.dimension]}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove question ${idx + 1}`}
                        onClick={() =>
                          onUpdateQuestions(questions.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer p-0.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <input
                      type="text"
                      aria-label={`Client question ${idx + 1}`}
                      value={q.question}
                      onChange={(e) => {
                        const next = [...questions];
                        next[idx] = { ...q, question: e.target.value };
                        onUpdateQuestions(next);
                      }}
                      className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                    />
                    <p className="text-[11px] text-slate-500">Why it matters: {q.reason}</p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
