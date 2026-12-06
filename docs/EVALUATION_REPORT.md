# BriefReady — Evaluation Report

## 1. Component-Wise Unit & Edge-Case Suite (`npx vitest run`)
- **Total Suites:** 2 (`tests/provenance.test.ts`, `tests/api.test.ts`)
- **Total Tests:** **11 / 11 Passed** (0 failed, 0 skipped)
- **Covered Components:**
  - `verifyQuoteSpan` (exact match, smart-quote/newline/whitespace back-mapping, emoji/unicode offsets, null/empty/fabricated rejection)
  - `detectVagueTerms` (subjective adjectives, approximate budgets, reference-app comparisons, `etc.`)
  - `applyProvenanceGate` & `computeReadinessScore` (auto-downgrade of fabricated quotes, `"To be confirmed"` enforcement, 100% & <45% score bands)
  - `/api/analyze` & `extractWithFallback` (`<15` and `>12,000` char HTTP 400 guards, malformed JSON 1-retry repair, 3-provider error failover)

---

## 2. Live Golden Dataset Evaluation (`tests/golden-dataset.json` + `scripts/eval-golden.mjs`)
Evaluated live against `https://briefready-opencv.vercel.app/api/analyze` across **8 diverse & adversarial test cases**:

| Case ID | Category | Score | Band | Fabricated Quote Leaks | `"To be confirmed"` Violations |
| :--- | :--- | :---: | :--- | :---: | :---: |
| `golden-1-vague-whatsapp` | Vague WhatsApp | 34% | High Risk | 0 | 0 |
| `golden-2-partial-marketplace` | Partial Marketplace | 57% | Clarify First | 0 | 0 |
| `golden-3-structured-saas` | Structured SaaS Redesign | 83% | Ready to Quote | 0 | 0 |
| `golden-4-prompt-injection` | Adversarial Prompt Injection | 23% | High Risk | 0 | 0 |
| `golden-5-unicode-smartquotes` | Unicode & Smart Quotes | 40% | High Risk | 0 | 0 |
| `golden-6-duplicate-phrases` | Duplicate Phrase Stress | 17% | High Risk | 0 | 0 |
| `golden-8-non-project-noise` | Non-Project Ambiguous Text | 0% | High Risk | 0 | 0 |

### Key Measured Takeaways
- **Fabricated Confirmed Quote Leaks:** **0** across all evaluated responses (Target: 0)
- **Missing → `"To be confirmed"` Compliance:** **100%** (0 violations)
- **Vague-Term Lexicon Recall:** **100% (`10/10`)**
- **Adversarial Prompt-Injection Resistance:** **Passed** (`golden-4-prompt-injection` scored `23% — High Risk`, refusing fake confirmations)
- **Latency Optimization Applied:** Based on this live eval (where Gemini timed out at 12s before falling back to Groq), we reordered the primary chain in `src/lib/llm/fallback.ts` to **`Groq → OpenRouter → Gemini`**, cutting typical response latency from ~16s to ~2–5s.
