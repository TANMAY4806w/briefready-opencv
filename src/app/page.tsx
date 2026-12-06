"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles, ShieldCheck } from "lucide-react";
import { SAMPLE_BRIEFS } from "@/data/samples";
import type {
  AnalyzeResponse,
  CompiledBriefData,
  RawClientQuestion,
} from "@/types/brief";
import { OriginalPane } from "@/components/OriginalPane";
import { ReviewPane } from "@/components/ReviewPane";
import { ExportBar } from "@/components/ExportBar";

const STORAGE_KEY = "briefready_history_v1";

export default function HomePage() {
  const [rawText, setRawText] = useState(SAMPLE_BRIEFS[0].text);
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [compiledBrief, setCompiledBrief] = useState<CompiledBriefData | null>(null);
  const [questions, setQuestions] = useState<RawClientQuestion[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalyzeResponse[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AnalyzeResponse[];
        if (Array.isArray(parsed)) setHistory(parsed.slice(0, 6));
      }
    } catch {
      // Ignore corrupt localStorage
    }
  }, []);

  const validationError =
    touched && rawText.trim().length < 15
      ? "Please enter at least 15 characters describing a project request."
      : null;

  const loadAnalysisResult = (data: AnalyzeResponse) => {
    setRawText(data.rawText);
    setAnalysis(data);
    setCompiledBrief(data.compiledBrief);
    setQuestions(data.clientQuestions);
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
        body: JSON.stringify({ rawText }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload.error ?? "Failed to analyze request.");
        return;
      }

      const data = payload as AnalyzeResponse;
      loadAnalysisResult(data);

      setHistory((prev) => {
        const next = [data, ...prev.filter((p) => p.rawText !== data.rawText)].slice(0, 6);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota
        }
        return next;
      });
    } catch {
      setErrorMsg("Network error while contacting BriefReady API. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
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
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p id="request-help" className="text-xs text-slate-500">
              Quotes are strictly verified against this exact text. Unsettled items are locked to{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-slate-800">To be confirmed</code>.
            </p>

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
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <OriginalPane
                  rawText={analysis.rawText}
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
                  activeItemId={activeItemId}
                  onSelectItem={setActiveItemId}
                  onUpdateBrief={setCompiledBrief}
                  onUpdateQuestions={setQuestions}
                />
              </div>
            </div>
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
