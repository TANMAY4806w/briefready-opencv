# BriefReady — Zero-Assumption Project Brief Reviewer

> **CodeAstra India 2026 — National Hackathon (Team OpenCV)**  
> **Live App:** https://briefready-opencv.vercel.app/  
> Turn vague, unstructured client requests into quote-locked project briefs, deliverables checklists, and risk-prioritised client questions—without silent AI assumptions.

---

## What BriefReady Solves
Freelancers and small teams routinely receive informal client requests (e.g., *"Build a modern website quickly"*) that omit page counts, content ownership, deadlines, and acceptance criteria. Generic AI tools silently invent missing details; **BriefReady** acts as an **epistemic brief compiler**:

- **Split-Pane Provenance:** Keeps the immutable original client request on the left and the structured review on the right with click-to-highlight source spans.
- **Deterministic Verbatim Quote-Locking:** Every `Confirmed` or `Unclear` item must match an exact substring (`[startOffset, endOffset]`) in the original text—unverified claims are automatically downgraded.
- **Epistemic Triage:** Separates `Confirmed` facts, `Unclear` / vague wording (`modern`, `ASAP`, `quickly`), and `Missing` decisions locked to `"To be confirmed"`.
- **Algorithmic Scope Readiness Score (0–100%):** Deterministically scores brief completeness (`Ready to Quote` / `Clarify First` / `High Risk`).
- **Editable & Copy-Ready Outputs:** Inline `User-Confirmed` edits, deliverables checklist, `P0`/`P1`/`P2` client questions, and 1-click Copy / `.md` export.

---

## Key Tech Stack
- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS, `shadcn/ui`
- **Backend & Validation:** Next.js Route Handlers (`/api/analyze`), `zod`
- **AI Extraction (Multi-Provider Fallback):** Gemini 2.5 Flash &rarr; Groq (`llama-3.3-70b-versatile`) &rarr; OpenRouter
- **Verification Core:** Pure TypeScript Deterministic Provenance Gate (2-pass substring matcher, vague-term lexicon, Readiness Score)
- **State & Testing:** Browser `localStorage`, Vitest

---

## Repository Reference Docs
- [`docs/ARCHITECTURE_AND_EDGE_CASES.md`](docs/ARCHITECTURE_AND_EDGE_CASES.md) — 3-stage pipeline & backend/security edge cases handled
- [`docs/EVALUATION_REPORT.md`](docs/EVALUATION_REPORT.md) — Component-wise Vitest & Golden Dataset live evaluation results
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

## Local Setup (Environment Variables)
Create a `.env.local` file in the project root (never committed to Git):
```env
GEMINI_API_KEY=your_gemini_key
GROQ_API_KEY=your_groq_key
OPENROUTER_API_KEY=your_openrouter_key
ASSEMBLYAI_API_KEY=your_assemblyai_key
```

---

## Team OpenCV
- **Tanmay Dattaram Patil** — Team Lead, Provenance Engine & AI/API Architect
- **Rajat Raju Gupta** — Frontend, Split-Pane UX & Validation Lead
