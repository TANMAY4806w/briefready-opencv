# BriefReady — Architecture & Edge Cases Handled

## 1. Three-Stage `Extract → Verify → Compile` Architecture
BriefReady decouples **semantic extraction** (LLM) from **epistemic verification** (pure TypeScript) so no AI hallucination can ever be presented as a confirmed client requirement:

1. **Stage 1 — Extract (`src/lib/llm/`):**
   - `POST /api/analyze` wraps the pasted request inside `<client_request>...</client_request>` XML delimiters and calls our multi-provider fallback chain (`Groq → OpenRouter → Gemini`).
   - Output is strictly parsed and validated against `RawLLMExtractionSchema` (`zod`). Invalid JSON triggers 1 schema-repair retry before failing over.
2. **Stage 2 — Verify (`src/lib/provenance/`):**
   - `matcher.ts`: Two-pass substring matcher against the immutable `rawText` returning exact `[startOffset, endOffset]` character spans.
   - `vagueDetector.ts`: Deterministic regex lexicon scanning for subjective/ambiguous terms (`modern`, `simple`, `clean`, `ASAP`, `quickly`, `fast`, `around 50k`, `like X`, `etc.`).
   - `gate.ts`: Any `confirmed` item without a verified verbatim quote is **automatically downgraded** to `unclear` (`unverifiedCitation: true`). Missing dimensions are explicitly locked to `"To be confirmed"`.
   - `readinessScore.ts`: Deterministic 0–100% Scope Readiness Score across 6 core dimensions (`Ready to Quote` ≥ 80%, `Clarify First` 45–79%, `High Risk` < 45%).
3. **Stage 3 — Compile (`src/components/`):**
   - Split-pane UI (`OriginalPane` + `ReviewPane` + `ExportBar`) with click-to-highlight source spans, inline `User-Confirmed` editing, P0/P1/P2 client questions, and 1-click Copy / `.md` export.

---

## 2. Backend & Security Edge Cases Handled

| Edge Case | How BriefReady Handles It | Tested In |
| :--- | :--- | :--- |
| **Fabricated / Paraphrased LLM Quotes** | `verifyQuoteSpan()` rejects non-matching quotes; `applyProvenanceGate()` auto-downgrades `confirmed` → `unclear` (`unverifiedCitation: true`) | `tests/provenance.test.ts` |
| **Smart Quotes, Newlines & Extra Whitespace** | Pass 2 normalizes smart quotes (`“”‘’`) and collapses whitespace while mapping indices back to original `rawText` offsets | `tests/provenance.test.ts` |
| **Unicode & Emojis** | Offset indexing preserves UTF-16 code-unit positions so `rawText.slice(startOffset, endOffset)` never corrupts | `tests/provenance.test.ts` |
| **Prompt-Injection Attacks** | User input is isolated in `<client_request>` XML tags; Provenance Gate still enforces quote verification & `"To be confirmed"` locks | `tests/golden-dataset.json` |
| **Empty, Ultra-Short (<15 chars) & >12k Inputs** | Rejected at `/api/analyze` with HTTP `400` before any LLM call | `tests/api.test.ts` |
| **Provider Rate Limits (429) & Timeouts** | 12s `AbortController` timeout + automatic failover across `Groq → OpenRouter → Gemini` | `tests/api.test.ts` |
| **Malformed LLM JSON** | Fence stripping + brace extraction + 1 automatic schema-repair retry before failing over | `tests/api.test.ts` |
| **Per-IP Abuse / Key Exhaustion** | Shared in-memory sliding-window rate limiter (25 req / 60s per IP) across `/api/analyze` & `/api/resolve` returning HTTP `429` | `src/lib/rateLimit.ts` |
| **XSS Injection in Client Text** | Zero `dangerouslySetInnerHTML`; all text and highlighted spans render via safe React text nodes | `src/components/OriginalPane.tsx` |
