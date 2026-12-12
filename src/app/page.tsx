"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles, ShieldCheck } from "lucide-react";
import { SAMPLE_BRIEFS } from "@/data/samples";
import { PROJECT_ARCHETYPES } from "@/data/archetypes";
import { resolveItemInline } from "@/lib/provenance/resolveMerge";
import type {
  AnalyzeResponse,
  CompiledBriefData,
  EditedFieldsMap,
  ProjectArchetype,
  RawClientQuestion,
} from "@/types/brief";
import { OriginalPane } from "@/components/OriginalPane";
import { ReviewPane } from "@/components/ReviewPane";
import { ExportBar } from "@/components/ExportBar";

const STORAGE_KEY = "briefready_history_v1";

export default function HomePage() {
  const [rawText, setRawText] = useState(SAMPLE_BRIEFS[0].text);
  const [archetype, setArchetype] = useState<ProjectArchetype>("general");
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolvingFollowUp, setResolvingFollowUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [compiledBrief, setCompiledBrief] = useState<CompiledBriefData | null>(null);
  const [questions, setQuestions] = useState<RawClientQuestion[]>([]);
  const [editedFields, setEditedFields] = useState<EditedFieldsMap>({});
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalyzeResponse[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AnalyzeResponse[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHistory(parsed.slice(0, 6));
          setRawText(parsed[0].rawText);
          setArchetype(parsed[0].archetype ?? "general");
          setAnalysis(parsed[0]);
          setCompiledBrief(parsed[0].compiledBrief);
          setQuestions(parsed[0].clientQuestions);
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, []);

  const persistHistory = (updated: AnalyzeResponse) => {
    setHistory((prev) => {
      const next = [updated, ...prev.filter((p) => p.requestId !== updated.requestId && p.rawText !== updated.rawText)].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  };

  const validationError =
    touched && rawText.trim().length < 15
      ? "Please enter at least 15 characters describing a project request."
      : null;

  const loadAnalysisResult = (data: AnalyzeResponse) => {
    setRawText(data.rawText);
    setAnalysis(data);
    setCompiledBrief(data.compiledBrief);
    setQuestions(data.clientQuestions);
    setEditedFields({});
    setActiveItemId(null);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setErrorMsg(null);

    if (rawText.trim().length < 15) {
      textareaRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText, archetype }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload.error ?? "Failed to analyze request.");
        return;
      }

      const data = payload as AnalyzeResponse;
      loadAnalysisResult(data);
      persistHistory(data);
    } catch {
      setErrorMsg("Network error while contacting BriefReady API. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBrief = (updated: CompiledBriefData, fieldKey?: string) => {
    setCompiledBrief(updated);
    if (fieldKey) {
      setEditedFields((prev) => ({ ...prev, [fieldKey]: true }));
    }
  };

  const handleResolveInline = (itemId: string, resolutionText: string) => {
    if (!analysis || !compiledBrief) return;
    const result = resolveItemInline({
      items: analysis.items,
      compiledBrief,
      questions,
      editedFields,
      itemId,
      resolutionText,
    });

    const updatedAnalysis: AnalyzeResponse = {
      ...analysis,
      items: result.items,
      compiledBrief: result.compiledBrief,
      clientQuestions: result.questions,
      readinessScore: result.readinessScore,
      readinessBand: result.readinessBand,
    };

    setAnalysis(updatedAnalysis);
    setCompiledBrief(result.compiledBrief);
    setQuestions(result.questions);
    persistHistory(updatedAnalysis);
  };

  const handleApplyFollowUp = async (followUpText: string): Promise<boolean> => {
    if (!analysis || !compiledBrief) return false;
    setResolvingFollowUp(true);
    setErrorMsg(null);

    const existingFollowUps = analysis.followUpTexts ?? [];
    const nextTurn = existingFollowUps.length + 1;

    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          followUpText,
          sourceTurn: nextTurn,
          existingItems: analysis.items,
          existingBrief: compiledBrief,
          editedFields,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload.error ?? "Failed to process client reply.");
        return false;
      }

      const updatedAnalysis: AnalyzeResponse = {
        ...analysis,
        followUpTexts: [...existingFollowUps, followUpText.trim()],
        providerUsed: payload.providerUsed ?? analysis.providerUsed,
        latencyMs: payload.latencyMs ?? analysis.latencyMs,
        items: payload.items,
        compiledBrief: payload.compiledBrief,
        clientQuestions: payload.clientQuestions,
        readinessScore: payload.readinessScore,
        readinessBand: payload.readinessBand,
      };

      setAnalysis(updatedAnalysis);
      setCompiledBrief(payload.compiledBrief);
      setQuestions(payload.clientQuestions);
      persistHistory(updatedAnalysis);
      return true;
    } catch {
      setErrorMsg("Network error while merging follow-up reply. Please retry.");
      return false;
    } finally {
      setResolvingFollowUp(false);
    }
  };

  const handleReset = () => {
    setRawText("");
    setAnalysis(null);
    setCompiledBrief(null);
    setQuestions([]);
    setEditedFields({});
    setActiveItemId(null);
    setTouched(false);
    setErrorMsg(null);
    textareaRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                BriefReady
              </h1>
              <p className="text-xs text-slate-500">
                Zero-Assumption Project Brief Reviewer
              </p>
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            Team OpenCV &bull; CodeAstra India 2026
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
        {/* Input Form */}
        <form
          onSubmit={handleAnalyze}
          aria-labelledby="input-form-heading"
          className="no-print rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
          noValidate
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              id="input-form-heading"
              htmlFor="client-request"
              className="text-sm font-bold text-slate-900"
            >
              Paste Client Project Request
            </label>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500 mr-1">Try sample:</span>
              {SAMPLE_BRIEFS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setRawText(sample.text);
                    setTouched(false);
                    setErrorMsg(null);
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 cursor-pointer"
                >
                  {sample.title} ({sample.channel})
                </button>
              ))}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            id="client-request"
            name="clientRequest"
            rows={4}
            required
            minLength={15}
            maxLength={12000}
            value={rawText}
            aria-invalid={Boolean(validationError)}
            aria-describedby="request-help request-error"
            onChange={(e) => setRawText(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="Paste a raw WhatsApp message, email, or call note from your client..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Project-type archetype lens">
              <span className="text-xs font-semibold text-slate-600 mr-1">Project Lens:</span>
              {PROJECT_ARCHETYPES.map((arch) => (
                <button
                  key={arch.id}
                  type="button"
                  title={arch.shortDesc}
                  aria-pressed={archetype === arch.id}
                  onClick={() => setArchetype(arch.id)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    archetype === arch.id
                      ? "border-blue-600 bg-blue-50 text-blue-800 font-semibold"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {arch.name}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Verifying &amp; Compiling...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Analyze Brief
                </>
              )}
            </button>
          </div>
          <p id="request-help" className="text-xs text-slate-500">
            Quotes are strictly verified against this exact text. Unsettled items are locked to{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">To be confirmed</code>.
          </p>

          {validationError && (
            <p id="request-error" role="alert" className="text-xs font-medium text-rose-700">
              {validationError}
            </p>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}
        </form>

        {/* Results Split-Pane */}
        {analysis && compiledBrief ? (
          <div className="space-y-4">
            <ExportBar
              analysis={analysis}
              compiledBrief={compiledBrief}
              questions={questions}
              history={history}
              onSelectHistory={loadAnalysisResult}
              onReset={handleReset}
            />

            <div className="no-print grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <OriginalPane
                  rawText={analysis.rawText}
                  followUpTexts={analysis.followUpTexts}
                  items={analysis.items}
                  vagueHits={analysis.vagueHits}
                  activeItemId={activeItemId}
                />
              </div>
              <div className="lg:col-span-7">
                <ReviewPane
                  analysis={analysis}
                  compiledBrief={compiledBrief}
                  questions={questions}
                  editedFields={editedFields}
                  activeItemId={activeItemId}
                  resolvingFollowUp={resolvingFollowUp}
                  onSelectItem={setActiveItemId}
                  onUpdateBrief={handleUpdateBrief}
                  onUpdateQuestions={setQuestions}
                  onResolveInline={handleResolveInline}
                  onApplyFollowUp={handleApplyFollowUp}
                />
              </div>
            </div>

            {/* Clean Print / PDF View */}
            <article className="print-only space-y-4 text-sm text-slate-900">
              <div className="border-b-2 border-slate-900 pb-2">
                <h2 className="text-xl font-bold">BriefReady — Project Brief &amp; Scope Audit</h2>
                <p className="text-xs text-slate-600">
                  Scope Readiness: {analysis.readinessScore}% ({analysis.readinessBand}) &bull; Lens:{" "}
                  {analysis.archetype ?? "general"}
                </p>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Project Goal</h3>
                <p>{compiledBrief.projectGoal}</p>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Deliverables Checklist</h3>
                <ul className="list-disc pl-5">
                  {compiledBrief.deliverablesChecklist.map((d) => (
                    <li key={d.id}>
                      [{d.status === "confirmed" || d.userConfirmed ? "Confirmed" : "To be confirmed"}] {d.item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Timeline &amp; Milestones</h3>
                <p>{compiledBrief.timelineMilestones}</p>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Constraints &amp; Content Ownership</h3>
                <p>{compiledBrief.constraintsOwnership}</p>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Definition of Done</h3>
                <p>{compiledBrief.definitionOfDone}</p>
              </div>
              <div>
                <h3 className="font-bold uppercase text-xs text-slate-600">Prioritised Client Questions</h3>
                <ol className="list-decimal pl-5">
                  {questions.map((q) => (
                    <li key={q.id}>
                      <strong>[{q.priority}]</strong> {q.question}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="border-t border-slate-300 pt-2">
                <h3 className="font-bold uppercase text-xs text-slate-600">Original Client Request</h3>
                <p className="whitespace-pre-wrap text-xs text-slate-700">{analysis.rawText}</p>
              </div>
            </article>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm text-slate-500">
            Click <strong>Analyze Brief</strong> above to inspect confirmed requirements, vague wording, missing decisions, and prioritised client questions.
          </div>
        )}
      </main>
    </div>
  );
}
