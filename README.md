# BriefReady — Zero-Assumption Project Brief Reviewer

> **CodeAstra India 2026 — National Hackathon (Team OpenCV — Round 3 Finalist)**  
> **Live App:** https://briefready-opencv.vercel.app/  
> Turn vague, unstructured client requests into quote-locked project briefs, deliverables checklists, and risk-prioritised client questions—without silent AI assumptions.

---

## Complete Feature Inventory (Every Feature Built)

### 1. Input, Samples & Guardrails
- **Single-Request Paste Workspace** with live character counter (`0 / 12,000 chars`) and inline validation (`< 15` chars intercepted before LLM calls).
- **3 One-Click Curated Sample Briefs** (*Vague Fitness Website*, *Partial Marketplace App*, *Structured SaaS Redesign*).
- **4 Project-Type Archetype Lenses (R3):** *General*, *Marketing Website*, *Web / Mobile App*, and *UI / UX Design* — switches instantaneously client-side even after an analysis is already loaded.
- **New Brief Reset & Refresh Auto-Restore:** One-click reset plus automatic `localStorage` draft restoration on page reload.

### 2. Zero-Assumption Provenance & Triage Engine
- **Split-Pane Immutable Original Request (`OriginalPane`):** Keeps raw client wording + follow-up replies visible side-by-side with color-coded highlights (green = confirmed, amber = unclear/vague, blue = selected evidence).
- **Two-Pass Substring Quote-Locking (`matcher.ts`):** Verifies every `Confirmed` and `Unclear` quote against `rawText` (including smart-quotes & whitespace back-mapping) and attaches `[startOffset, endOffset]`.
- **Click-to-Highlight Evidence:** Clicking any triage card scrolls to and highlights the exact quoted substring in the left pane.
- **Auto-Downgrade Anti-Hallucination Gate (`gate.ts`):** Automatically downgrades any `Confirmed` claim whose quote isn't found verbatim in the source text.
- **Deterministic Vague-Term Lexicon (`vagueDetector.ts`):** Flags subjective/ambiguous qualifiers (*modern, simple, clean, ASAP, quickly, fast, around 50k, like X, etc.*).
- **`To be confirmed` Enforcement:** Missing dimensions are never invented by AI and remain strictly locked to `"To be confirmed"`.
- **Monotonic Scope Readiness Score (0–100%):** Dimension-averaged formula (`Ready to Quote` ≥ 80%, `Clarify First` 45–79%, `High Risk` < 45%).

### 3. Multi-Turn Resolution, Editing & Export
- **Inline Card Resolution (R3):** `Resolve` button on any `Unclear`/`Missing` card upgrades it to `USER-CONFIRMED`, updates unset brief fields, removes answered questions, and increases Readiness Score live.
- **Paste Client Follow-Up Reply (`POST /api/resolve`, R3):** Includes a 1-click **Try sample reply** helper; appends `Client Follow-up Reply #N` to `OriginalPane`, quote-locks new claims, runs vague-term detection on the reply, preserves unanswered Turn-0 questions, and protects manual `User-Confirmed` edits.
- **Full Inline Brief & Checklist Editor:** Edit `Project Goal`, `Deliverables Checklist` (check/uncheck, `+ Add Item`, delete), `Functional Requirements` (`+ Add Req`, delete), `Timeline`, `Constraints & Ownership`, and `Definition of Done`, persisted to `localStorage`.
- **Risk-Ranked Client Questions (`P0` / `P1` / `P2`) + Tone Selector (R3):** Edit, add, or remove questions; switch **Concise / Friendly / Formal** with a live **Ready-to-Send Preview** box and 1-click **Copy All Questions**.
- **Client-Named `.md` & Multi-Page Print/PDF Export (R3):** `Copy Full Brief`, `Export .md`, `Print / Save PDF` (classic Navy/Slate A4 layout with `break-inside: avoid` per card and dynamic filename based on the client's project goal, e.g. `BriefReady_Create_modern_website_67pct.pdf`), and `Recent Drafts` switcher.

### 4. Backend Resilience & Security
- **3-Provider LLM Fallback Chain:** `Groq (openai/gpt-oss-120b)` &rarr; `OpenRouter (google/gemini-4-hydrogen)` &rarr; `Gemini (gemini-flash-latest)` with 12s timeouts and 1 schema-repair retry.
- **Prompt-Injection & XSS Protection:** `<client_request>` XML delimiters in prompts, zero `dangerouslySetInnerHTML`, server-side API key isolation, and per-IP sliding-window rate limiting (`25 req/min`).

---

## Key Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Validation:** Next.js Route Handlers (`/api/analyze`, `/api/resolve`), `zod`
- **AI Extraction (Multi-Provider Fallback):** Groq (`openai/gpt-oss-120b`) &rarr; OpenRouter (`google/gemini-4-hydrogen`) &rarr; Gemini (`gemini-flash-latest`)
- **Verification Core:** Pure TypeScript Deterministic Provenance Gate (`src/lib/provenance/`)
- **Testing & Eval:** Vitest (**20/20 unit tests**) + 16-case Golden Dataset (`scripts/eval-golden.mjs`)

---

## Clone & Run Locally

```bash
git clone https://github.com/TANMAY4806w/briefready-opencv.git
cd briefready-opencv
npm install
```

Create a `.env.local` file in the project root:
```env
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
OPENROUTER_API_KEY=your_openrouter_key
```

Run the development server and test suites:
```bash
npm run dev                 # http://localhost:3000
npx vitest run              # 20/20 component & edge-case tests
npm run build               # production TypeScript & Next.js build
node scripts/eval-golden.mjs # 16-case live Golden Dataset evaluation
```

---

## Repository Reference Docs
- [`docs/ARCHITECTURE_AND_EDGE_CASES.md`](docs/ARCHITECTURE_AND_EDGE_CASES.md) — 3-stage pipeline & backend/security edge cases handled
- [`docs/EVALUATION_REPORT.md`](docs/EVALUATION_REPORT.md) — 20/20 Vitest & 16-case Golden Dataset evaluation results
- [`docs/BriefReady_Problem_Statement.txt`](docs/BriefReady_Problem_Statement.txt) — Official hackathon problem statement & rules
- [`docs/BriefReady_Team_OpenCV_Round1_Plan.pdf`](docs/BriefReady_Team_OpenCV_Round1_Plan.pdf) — Team OpenCV's Round 1 architecture & product plan

---

## Live Application Screenshots

| Input & Sample Briefs | Triage & Quote-Highlighting |
| :---: | :---: |
| ![Input Workspace](docs/screenshots/01-input-workspace.png) | ![Triage and Quotes](docs/screenshots/02-triage-and-quotes.png) |

| Editable Brief & Deliverables Checklist | Prioritised Client Questions |
| :---: | :---: |
| ![Editable Brief](docs/screenshots/03-editable-brief.png) | ![Client Questions](docs/screenshots/04-client-questions.png) |

---

## Team OpenCV
- **Tanmay Dattaram Patil** — Team Lead, Provenance Engine, AI/API Architecture & Full-Stack Implementation
- **Rajat Raju Gupta** — Registered Team Member
