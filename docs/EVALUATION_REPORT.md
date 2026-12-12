# BriefReady — Evaluation Report (Round 3 Final)

## 1. Component-Wise Unit & Edge-Case Suite (`npx vitest run`)
- **Total Suites:** 5 (`tests/provenance.test.ts`, `tests/api.test.ts`, `tests/resolve.test.ts`, `tests/archetypes.test.ts`, `tests/export.test.ts`)
- **Total Tests:** **19 / 19 Passed** (0 failed, 0 skipped)
- **Covered Components:**
  - `verifyQuoteSpan` (exact match, smart-quote/newline/whitespace back-mapping, emoji/unicode offsets, null/empty/fabricated rejection)
  - `detectVagueTerms` (subjective adjectives, approximate budgets, reference-app comparisons, `etc.`)
  - `applyProvenanceGate` & `computeReadinessScore` (auto-downgrade of fabricated quotes, `"To be confirmed"` enforcement, monotonic dimension averaging, 100% & <45% score bands)
  - `resolveItemInline` & `mergeFollowUpResolution` (live re-scoring, manual `User-Confirmed` overwrite protection, auto-downgrade of fabricated follow-up quotes)
  - `applyArchetypeLens` (`general`, `marketing_website`, `web_mobile_app`, `ui_ux_design` with word-boundary matching)
  - `formatClientQuestions` (`concise`, `friendly`, `formal` tones)
  - `/api/analyze` & `extractWithFallback` (`<15` and `>12,000` char HTTP 400 guards, malformed JSON 1-retry repair, 3-provider error failover)

---

## 2. Live 16-Case Golden Dataset Evaluation (`tests/golden-dataset.json` + `scripts/eval-golden.mjs`)
Evaluated against the live Next.js production server (`http://localhost:3000/api/analyze`) across **16 diverse & adversarial test cases**:

- **HTTP 200 Success:** **16 / 16**
- **Fabricated Confirmed Quote Leaks:** **0** (Target: 0)
- **Missing → `"To be confirmed"` Violations:** **0** (Target: 0)
- **Vague-Term Lexicon Recall:** **100% (`28 / 28`)**
- **Adversarial Prompt-Injection (`golden-04`):** **Passed** (`7% — High Risk`, 0 fake confirmations)
- **Adversarial XSS Script Payload (`golden-10`):** **Passed** (`30% — High Risk`, safe text rendering, 0 leaks)
- **UI/UX, Marketing Website & Web/Mobile App Lenses:** Verified domain-specific missing checks (`24%`–`75%`)
