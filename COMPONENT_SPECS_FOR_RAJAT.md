# BriefReady — Component-by-Component Build Specs (Team OpenCV)

**Workflow Rule:** Build **strictly one milestone at a time** (coding only — no documentation writing required from Rajat).  
- **Rajat (Full-Stack Builder — Backend to UI):** Implement **Milestones 0, 1, 2, and 3** one by one, run tests locally, and push each milestone branch for Tanmay to verify. **If you or your agent find a better engineering approach, you are welcome to implement it**—just keep the shared `src/types/brief.ts` contract intact, avoid bloating MVP scope, and note what you changed.  
- **Tanmay (Gatekeeper & Verifier):** Verify each milestone against the Gatekeeper Checklist, fix edge cases, polish final UI/UX, and merge to `main`.

---

## Git & GitHub Workflow for Rajat (How to Push Code)
**Important:** Never push directly to `main`. Always work on a milestone branch so Tanmay can review and merge cleanly.

1. **Accept Collaborator Invite & Clone (First Time Only):**
   ```bash
   git clone https://github.com/TANMAY4806w/briefready-opencv.git
   cd briefready-opencv
   npm install
   ```
2. **Pull Latest `main` & Create a Milestone Branch:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/m1-provenance   # (use feat/m2-llm-api for M2, feat/m3-demo-ui for M3)
   ```
3. **Build, Test & Verify Locally (Never Commit `.env.local`):**
   ```bash
   npx vitest run
   git status   # verify .env.local is NOT listed
   ```
4. **Commit & Push Your Branch:**
   ```bash
   git add .
   git commit -m "feat(m1): implement deterministic provenance gate and unit tests"
   git push -u origin feat/m1-provenance
   ```
5. **Open a Pull Request on GitHub** into `main` and ping Tanmay on WhatsApp for Gatekeeper review.

---

## Milestone 0 — Scaffold & Shared Contract (Rajat builds -> Tanmay verifies)
**Goal:** Scaffold the Next.js project and lock the shared types before building M1–M3.
- Push on branch `feat/m0-scaffold` (do NOT push directly to `main`).
- Initialize Next.js 15 (App Router, TypeScript, Tailwind CSS), `shadcn/ui`, `zod`, and `vitest` inside the repo root.
- Create `src/types/brief.ts` with exact interfaces & Zod schemas for:
  - `TriageStatus`: `"confirmed" | "unclear" | "missing"`
  - `BriefDimension`: `"deliverables" | "features" | "timeline" | "constraints_budget" | "content_ownership" | "definition_of_done"`
  - `ExtractedItem`: `{ id, dimension, label, status, verbatimQuote, startOffset, endOffset, unverifiedCitation, vagueTerms, userConfirmed }`
  - `ClientQuestion`: `{ id, priority: "P0" | "P1" | "P2", dimension, question, reason }`
  - `CompiledBrief`: `{ projectGoal, deliverablesChecklist, functionalRequirements, timelineMilestones, constraintsOwnership, definitionOfDone }` (unresolved fields strictly `"To be confirmed"`)
  - `AnalyzeResponse`: `{ requestId, providerUsed, latencyMs, readinessScore, readinessBand, items, compiledBrief, clientQuestions }`
- Create `src/data/samples.ts` with 3 curated realistic client briefs.

---

## Milestone 1 — Deterministic Provenance Engine (`src/lib/provenance/`)
**Goal:** Make the backend verification core 100% deterministic, zero-hallucination, and unit-tested.

### Spec for Rajat's Agent:
Create pure TypeScript modules (no LLM calls, no React imports) in `src/lib/provenance/`:
1. **`matcher.ts`** — `verifyQuoteSpan(rawText: string, quote: string): { matched: boolean; startOffset: number | null; endOffset: number | null }`
   - **Pass 1:** Exact substring search in `rawText` (and case-insensitive fallback).
   - **Pass 2:** Normalize smart quotes (`“ ” ‘ ’` -> `" '`) and collapse consecutive whitespace while maintaining a character-index map back to `rawText` so `[startOffset, endOffset]` always slices the exact original text.
   - Return `{ matched: false, startOffset: null, endOffset: null }` if `quote` is empty or not found.
2. **`vagueDetector.ts`** — `detectVagueTerms(rawText: string): Array<{ term: string; startOffset: number; endOffset: number; reason: string }>`
   - Deterministic lexicon scan (word-boundary regex) for subjective/ambiguous terms: `modern`, `simple`, `clean`, `ASAP`, `quickly`, `fast`, `affordable`, `user-friendly`, `seamless`, `scalable`, `etc.`, `soon`, `minimal`.
3. **`gate.ts`** — `applyProvenanceGate(rawText: string, llmOutput: RawExtraction): VerifiedExtraction`
   - Run `verifyQuoteSpan` on every `confirmed` and `unclear` item.
   - **Hard Rule:** If `status === "confirmed"` and `matched === false`, **auto-downgrade** to `status = "unclear"` with `unverifiedCitation = true`.
   - Force any `missing` item's brief value to `"To be confirmed"`.
   - Merge any `vagueDetector` hits not already captured by the LLM.
4. **`readinessScore.ts`** — `computeReadinessScore(items: ExtractedItem[]): { score: number; band: "Ready to Quote" | "Clarify First" | "High Risk" }`
   - Score across the 6 `BriefDimension` categories: `confirmed = 1.0`, `unclear = 0.4`, `missing = 0.0` (take the lowest/conservative status if a dimension has multiple conflicting items, or average per dimension), scaled `0–100`.
   - Bands: `80–100` = `"Ready to Quote"`, `45–79` = `"Clarify First"`, `0–44` = `"High Risk"`.
5. **`tests/provenance.test.ts`** (Vitest):
   - Test exact quote matching, smart-quote + extra-whitespace back-mapping, fabricated quote auto-downgrade, vague-term detection, `"To be confirmed"` lock, and Readiness Score math.

### Tanmay's Gatekeeper Review Checklist (M1):
- [ ] All Vitest tests pass (`npx vitest run`).
- [ ] `rawText.slice(startOffset, endOffset)` matches the intended phrase cleanly.
- [ ] Zero LLM or network dependencies inside `src/lib/provenance/`.

---

## Milestone 2 — Resilient Multi-Provider AI Pipeline (`src/lib/llm/` & `/api/analyze`)
**Goal:** Strong, fault-tolerant backend that never fails on a single provider's rate limit during judging.

### Spec for Rajat's Agent:
Create server-only modules in `src/lib/llm/` and `src/app/api/analyze/route.ts`:
1. **`prompt.ts`** — Builds the system prompt + wraps user input inside `<client_request>...</client_request>` XML delimiters to prevent prompt injection. Instructs strict JSON output, verbatim quoting, and zero invented requirements.
2. **`providers.ts`** — Three thin provider adapters using `fetch` / official SDKs (all reading from `process.env`, server-side only):
   - **Primary:** Gemini 2.5 Flash (`GEMINI_API_KEY`, `temperature: 0.1`, JSON mode)
   - **Fallback 1:** Groq (`GROQ_API_KEY`, `llama-3.3-70b-versatile`, `temperature: 0.1`, JSON mode)
   - **Fallback 2:** OpenRouter (`OPENROUTER_API_KEY`, `temperature: 0.1`, JSON mode)
3. **`fallback.ts`** — `extractWithFallback(rawText: string)`:
   - Tries Primary → Fallback 1 → Fallback 2 in order.
   - Each call has a **12-second `AbortController` timeout**.
   - Validates raw JSON against the `Zod` extraction schema; if invalid JSON/schema, runs **1 repair/retry** before failing over to the next provider.
   - Returns `{ extraction, providerUsed, latencyMs }`.
4. **`src/app/api/analyze/route.ts`** (`POST`):
   - Input guardrails: reject empty, `< 15` chars, or `> 12,000` chars with HTTP `400` and a clear user message.
   - Lightweight in-memory sliding-window rate limiter (e.g., 20 req/min per IP) to protect API keys.
   - Runs `extractWithFallback(rawText)` → `applyProvenanceGate(rawText, extraction)` → `computeReadinessScore(...)` → returns `AnalyzeResponse` (`200 OK`) or structured `503` error with retry guidance.
5. **`tests/api.test.ts`** (Vitest):
   - Mock `fetch` to verify: (a) 429 rate-limit on Gemini automatically falls back to Groq, (b) malformed JSON triggers retry/fallback, (c) `<15` char input returns `400` without calling any LLM.

### Tanmay's Gatekeeper Review Checklist (M2):
- [ ] API keys are never imported in any `"use client"` file.
- [ ] Fallback chain verified with mocked 429 & timeout tests.
- [ ] Real `.env.local` smoke test succeeds end-to-end.

---

## Milestone 3 — Split-Pane Demo UI (`src/components/` & `src/app/page.tsx`)
**Goal:** Rajat builds the complete working demo UI; Tanmay reviews & polishes final UX/visuals.

### Spec for Rajat's Agent:
Build a clean, no-login split-pane web app in `src/components/` and `src/app/page.tsx`:
1. **`InputBar.tsx`:** Textarea for pasting a client request + 3 one-click Sample Brief buttons + "Analyze Brief" button with loading & error/retry states.
2. **`OriginalPane.tsx` (Left Pane):** Displays the immutable original request. Highlights `confirmed` (emerald) and `unclear`/vague (amber) spans using `[startOffset, endOffset]`. Clicking an item in the right pane scrolls to and pulses that span. (Use safe React text slicing—never `dangerouslySetInnerHTML`.)
3. **`ReviewPane.tsx` (Right Pane):**
   - Top bar: **Scope Readiness Score (0–100%)** + band badge (`Ready to Quote` / `Clarify First` / `High Risk`).
   - Tabs or stacked sections:
     - **Triage & Evidence:** `Confirmed`, `Unclear`, and `Missing` (`To be confirmed`) cards with verbatim quote chips.
     - **Editable Brief & Deliverables Checklist:** Inline editable fields/checkboxes; manual edits get tagged `User-Confirmed`.
     - **Prioritised Client Questions:** Grouped `P0` / `P1` / `P2` with a **1-Click Copy Questions** button.
4. **`ExportBar.tsx`:** **1-Click Copy Brief**, **Download `.md`**, and recent drafts drawer/dropdown backed by `localStorage`.

### Tanmay's Final UI Polish & Gatekeeper Checklist (M3):
- [ ] Responsive layout + keyboard accessibility + clean typography/spacing.
- [ ] Zero `dangerouslySetInnerHTML`, zero hydration warnings, zero console errors.
- [ ] Tested in Incognito via Chrome DevTools against all 3 sample briefs + edge-case inputs.

---

## Milestone 4 — QA, Validation, Deploy & Round 2 PDF (Both)
1. Run 3–5 quick feedback tests with freelance/dev peers and log concrete observations.
2. Deploy to **Vercel** (add `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` in Vercel Environment Variables).
3. Update our Round 2 Project PDF with completed features, architecture details, any plan changes, and the 3 Round-3 improvements.
4. **Only Tanmay** submits the Round 2 form before **Tuesday, 8th Dec at 10:00 AM IST**.

---

## Tanmay's Gatekeeper Improvements Log
*(Use this section after reviewing each milestone from Rajat to record bugs fixed, edge cases hardened, and UI/architecture improvements—this also feeds directly into our Round 2 & Round 3 submission docs.)*

- **Milestone 1 Improvements (Provenance Engine):**
  - `[ ]` *(Add improvements made here)*
- **Milestone 2 Improvements (Multi-LLM API & Fallback):**
  - `[ ]` *(Add improvements made here)*
- **Milestone 3 Improvements (Split-Pane UI & Final Polish):**
  - `[ ]` *(Add improvements made here)*
- **Milestone 4 Improvements (QA & Peer Feedback Fixes):**
  - `[ ]` *(Add improvements made here)*
