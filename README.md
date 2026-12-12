# BriefReady — Zero-Assumption Project Brief Reviewer

> **CodeAstra India 2026 — National Hackathon (Team OpenCV — Round 3 Finalist)**  
> **Live App:** https://briefready-opencv.vercel.app/  
> Turn vague, unstructured client requests into quote-locked project briefs, deliverables checklists, and risk-prioritised client questions—without silent AI assumptions.

---

## Core Features & Round 3 Improvements
- **Split-Pane Provenance:** Keeps the immutable original client request on the left and the structured review on the right with click-to-highlight source spans (`[startOffset, endOffset]`).
- **Deterministic Verbatim Quote-Locking:** Every `Confirmed` or `Unclear` item must match an exact substring in the original text—unverified claims are automatically downgraded.
- **Epistemic Triage & Scope Readiness Score (0–100%):** Separates `Confirmed` facts, `Unclear` wording (`modern`, `ASAP`, `quickly`), and `Missing` decisions locked to `"To be confirmed"`, with a monotonic readiness score.
- **Inline Clarification Resolution & Live Re-Scoring (R3):** Resolve `Unclear`/`Missing` items inline or paste a client's follow-up reply (`POST /api/resolve`) to update the brief and score live without overwriting manual `User-Confirmed` edits.
- **Project-Type Archetype Lenses (R3):** Selectable lenses (*General*, *Marketing Website*, *Web / Mobile App*, *UI / UX Design*) that flag domain-specific missing decisions.
- **Tone Selector, Print/PDF & Refresh Persistence (R3):** Copy client questions in *Concise*, *Friendly*, or *Formal* tone; export `.md` or clean A4 Print/PDF; auto-restore active drafts from `localStorage` on page refresh.

---

## Key Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Validation:** Next.js Route Handlers (`/api/analyze`, `/api/resolve`), `zod`
- **AI Extraction (Multi-Provider Fallback):** Groq (`openai/gpt-oss-120b`) &rarr; OpenRouter (`google/gemini-4-hydrogen`) &rarr; Gemini (`gemini-flash-latest`)
- **Verification Core:** Pure TypeScript Deterministic Provenance Gate (`src/lib/provenance/`)
- **Testing & Eval:** Vitest (**19/19 unit tests**) + 16-case Golden Dataset (`scripts/eval-golden.mjs`)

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
npx vitest run              # 19/19 component & edge-case tests
npm run build               # production TypeScript & Next.js build
node scripts/eval-golden.mjs # 16-case live Golden Dataset evaluation
```

---

## Repository Reference Docs
- [`docs/ARCHITECTURE_AND_EDGE_CASES.md`](docs/ARCHITECTURE_AND_EDGE_CASES.md) — 3-stage pipeline & backend/security edge cases handled
- [`docs/EVALUATION_REPORT.md`](docs/EVALUATION_REPORT.md) — 19/19 Vitest & 16-case Golden Dataset evaluation results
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
