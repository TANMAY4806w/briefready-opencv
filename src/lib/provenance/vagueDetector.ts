import type { VagueTermHit } from "@/types/brief";

interface LexiconEntry {
  pattern: RegExp;
  reason: string;
}

const VAGUE_LEXICON: LexiconEntry[] = [
  {
    pattern: /\bmodern\b/gi,
    reason: "Subjective design style; needs reference URLs or brand guidelines.",
  },
  {
    pattern: /\bsimple\b/gi,
    reason: "Ambiguous scope; specify exact pages, flows, or features.",
  },
  {
    pattern: /\bclean\b/gi,
    reason: "Subjective UI preference; clarify layout/design expectations.",
  },
  {
    pattern: /\basap\b/gi,
    reason: "No concrete deadline; confirm an exact target launch date.",
  },
  {
    pattern: /\bquickly\b/gi,
    reason: "No concrete timeline; confirm target delivery date or sprint length.",
  },
  {
    pattern: /\bfast\b/gi,
    reason: "Ambiguous speed/timeline expectation; clarify target date or performance metric.",
  },
  {
    pattern: /\bsoon\b/gi,
    reason: "Unbounded timeline; ask for a specific target date.",
  },
  {
    pattern: /\baffordable\b/gi,
    reason: "No budget range stated; confirm an explicit budget ceiling.",
  },
  {
    pattern: /\buser-friendly\b/gi,
    reason: "Subjective UX goal; define key user journeys or accessibility targets.",
  },
  {
    pattern: /\bmobile-friendly\b/gi,
    reason: "Clarify responsive breakpoints or mobile-first priorities.",
  },
  {
    pattern: /\bseamless\b/gi,
    reason: "Vague integration/UX expectation; specify exact systems or flows.",
  },
  {
    pattern: /\bscalable\b/gi,
    reason: "Undefined scale target; clarify expected traffic or user volume.",
  },
  {
    pattern: /\bminimal\b/gi,
    reason: "Ambiguous scope; confirm which features are must-have vs. excluded.",
  },
  {
    pattern: /\betc\.?/gi,
    reason: "Open-ended list; ask the client to enumerate all remaining items.",
  },
  {
    pattern: /\baround\s+[\d$₹€£,]+k?\b/gi,
    reason: "Approximate budget/estimate; confirm whether fixed or flexible.",
  },
  {
    pattern: /\blike\s+[A-Z][a-zA-Z0-9]+\b/g,
    reason: "Reference-product comparison ('like X') hides specific feature expectations.",
  },
];

/**
 * Deterministically scans `rawText` for common ambiguous qualifiers and returns
 * exact character-offset hits.
 */
export function detectVagueTerms(rawText: string): VagueTermHit[] {
  const hits: VagueTermHit[] = [];

  for (const entry of VAGUE_LEXICON) {
    const regex = new RegExp(entry.pattern.source, entry.pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawText)) !== null) {
      hits.push({
        term: match[0],
        startOffset: match.index,
        endOffset: match.index + match[0].length,
        reason: entry.reason,
      });
    }
  }

  return hits.sort((a, b) => a.startOffset - b.startOffset);
}
