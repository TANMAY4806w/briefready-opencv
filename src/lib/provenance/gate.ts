import type {
  BriefDimension,
  CompiledBriefData,
  RawLLMExtraction,
  VagueTermHit,
  VerifiedItem,
} from "@/types/brief";
import { verifyQuoteSpan } from "./matcher";
import { detectVagueTerms } from "./vagueDetector";

const DIMENSION_LABELS: Record<BriefDimension, string> = {
  deliverables: "Deliverables & Pages",
  features: "Core Functional Features",
  timeline: "Timeline & Target Deadline",
  constraints_budget: "Budget & Technical Constraints",
  content_ownership: "Content & Asset Ownership",
  definition_of_done: "Definition of Done / Acceptance Criteria",
};

const ALL_DIMENSIONS: BriefDimension[] = [
  "deliverables",
  "features",
  "timeline",
  "constraints_budget",
  "content_ownership",
  "definition_of_done",
];

function findOverlappingVagueTerms(
  startOffset: number | null,
  endOffset: number | null,
  vagueHits: VagueTermHit[]
): string[] {
  if (startOffset === null || endOffset === null) return [];
  return vagueHits
    .filter((v) => v.startOffset < endOffset && v.endOffset > startOffset)
    .map((v) => v.term);
}

/**
 * Enforces BriefReady's zero-assumption contract:
 * - Verifies every Confirmed/Unclear quote against `rawText`
 * - Auto-downgrades unverified Confirmed claims to Unclear
 * - Ensures all 6 core dimensions are accounted for (missing -> "To be confirmed")
 */
export function applyProvenanceGate(
  rawText: string,
  extraction: RawLLMExtraction
): {
  items: VerifiedItem[];
  vagueHits: VagueTermHit[];
  compiledBrief: CompiledBriefData;
} {
  const vagueHits = detectVagueTerms(rawText);

  const items: VerifiedItem[] = extraction.items.map((item) => {
    if (item.status === "missing") {
      return {
        ...item,
        detail: "To be confirmed",
        verbatimQuote: null,
        startOffset: null,
        endOffset: null,
        unverifiedCitation: false,
        vagueTerms: [],
        userConfirmed: false,
      };
    }

    const match = verifyQuoteSpan(rawText, item.verbatimQuote);
    const unverifiedCitation = !match.matched;
    const finalStatus =
      item.status === "confirmed" && unverifiedCitation ? "unclear" : item.status;

    const overlappingVague = findOverlappingVagueTerms(
      match.startOffset,
      match.endOffset,
      vagueHits
    );

    return {
      ...item,
      status: finalStatus,
      reason: unverifiedCitation
        ? `${item.reason ? item.reason + " " : ""}[Auto-downgraded: quote not found verbatim in original request]`
        : item.reason,
      startOffset: match.startOffset,
      endOffset: match.endOffset,
      unverifiedCitation,
      vagueTerms: overlappingVague,
      userConfirmed: false,
    };
  });

  // Ensure every core dimension has at least one entry
  for (const dim of ALL_DIMENSIONS) {
    if (!items.some((i) => i.dimension === dim)) {
      items.push({
        id: `missing-${dim}`,
        dimension: dim,
        label: DIMENSION_LABELS[dim],
        detail: "To be confirmed",
        status: "missing",
        verbatimQuote: null,
        reason: "Not mentioned in the original client request.",
        startOffset: null,
        endOffset: null,
        unverifiedCitation: false,
        vagueTerms: [],
        userConfirmed: false,
      });
    }
  }

  const safeField = (val: string | undefined): string =>
    val && val.trim().length > 0 ? val.trim() : "To be confirmed";

  const compiledBrief: CompiledBriefData = {
    projectGoal: safeField(extraction.compiledBrief.projectGoal),
    deliverablesChecklist: extraction.compiledBrief.deliverablesChecklist.map((d) => ({
      id: d.id,
      item: d.status === "missing" ? `${d.item} (To be confirmed)` : d.item,
      status: d.status,
      userConfirmed: false,
    })),
    functionalRequirements:
      extraction.compiledBrief.functionalRequirements.length > 0
        ? extraction.compiledBrief.functionalRequirements
        : ["To be confirmed"],
    timelineMilestones: safeField(extraction.compiledBrief.timelineMilestones),
    constraintsOwnership: safeField(extraction.compiledBrief.constraintsOwnership),
    definitionOfDone: safeField(extraction.compiledBrief.definitionOfDone),
  };

  return { items, vagueHits, compiledBrief };
}
