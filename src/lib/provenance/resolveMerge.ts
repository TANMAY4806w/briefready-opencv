import type {
  BriefDimension,
  CompiledBriefData,
  EditedFieldsMap,
  RawClientQuestion,
  RawLLMExtraction,
  ReadinessBand,
  VagueTermHit,
  VerifiedItem,
} from "@/types/brief";
import { computeReadinessScore } from "./readinessScore";
import { verifyQuoteSpan } from "./matcher";
import { detectVagueTerms } from "./vagueDetector";

const isUnset = (val: string | undefined): boolean =>
  !val || val.trim() === "" || val.trim().toLowerCase() === "to be confirmed";

function applyDimensionToBrief(
  brief: CompiledBriefData,
  dimension: BriefDimension,
  detail: string,
  editedFields: EditedFieldsMap
): CompiledBriefData {
  const next = { ...brief };

  if (dimension === "timeline" && !editedFields.timelineMilestones && isUnset(next.timelineMilestones)) {
    next.timelineMilestones = detail;
  } else if (
    (dimension === "constraints_budget" || dimension === "content_ownership") &&
    !editedFields.constraintsOwnership
  ) {
    if (isUnset(next.constraintsOwnership)) {
      next.constraintsOwnership = detail;
    } else if (!next.constraintsOwnership.includes(detail)) {
      next.constraintsOwnership = `${next.constraintsOwnership}; ${detail}`;
    }
  } else if (
    dimension === "definition_of_done" &&
    !editedFields.definitionOfDone &&
    isUnset(next.definitionOfDone)
  ) {
    next.definitionOfDone = detail;
  } else if (dimension === "deliverables") {
    const exists = next.deliverablesChecklist.some(
      (d) => d.item.toLowerCase() === detail.toLowerCase()
    );
    if (!exists) {
      next.deliverablesChecklist = [
        ...next.deliverablesChecklist,
        {
          id: `del-res-${Date.now()}`,
          item: detail,
          status: "confirmed",
          userConfirmed: true,
        },
      ];
    }
  } else if (dimension === "features") {
    const filtered = next.functionalRequirements.filter((r) => !isUnset(r));
    if (!filtered.includes(detail)) {
      next.functionalRequirements = [...filtered, detail];
    }
  }

  return next;
}

/**
 * Resolves a single Unclear/Missing item inline with a user-supplied answer,
 * preserving any manual User-Confirmed edits and recomputing the Readiness Score.
 */
export function resolveItemInline(params: {
  items: VerifiedItem[];
  compiledBrief: CompiledBriefData;
  questions: RawClientQuestion[];
  editedFields: EditedFieldsMap;
  itemId: string;
  resolutionText: string;
}): {
  items: VerifiedItem[];
  compiledBrief: CompiledBriefData;
  questions: RawClientQuestion[];
  readinessScore: number;
  readinessBand: ReadinessBand;
} {
  const answer = params.resolutionText.trim();
  let resolvedDim: BriefDimension | null = null;

  const updatedItems = params.items.map((item) => {
    if (item.id !== params.itemId) return item;
    resolvedDim = item.dimension;
    return {
      ...item,
      status: "confirmed" as const,
      detail: answer,
      reason: "Resolved inline by builder (User-Confirmed).",
      unverifiedCitation: false,
      vagueTerms: [],
      userConfirmed: true,
    };
  });

  let updatedBrief = { ...params.compiledBrief };
  if (resolvedDim) {
    updatedBrief = applyDimensionToBrief(
      updatedBrief,
      resolvedDim,
      answer,
      params.editedFields
    );
  }

  const remainingQuestions = params.questions.filter((q) => {
    const dimItems = updatedItems.filter((i) => i.dimension === q.dimension);
    return dimItems.some((i) => i.status !== "confirmed");
  });

  const readiness = computeReadinessScore(updatedItems);

  return {
    items: updatedItems,
    compiledBrief: updatedBrief,
    questions: remainingQuestions,
    readinessScore: readiness.score,
    readinessBand: readiness.band,
  };
}

/**
 * Merges a verified follow-up client reply extraction into the current brief state:
 * - Preserves manual User-Confirmed edits
 * - Preserves unanswered Turn-0 questions on still-unresolved dimensions
 * - Runs deterministic vague-term detection on the follow-up reply
 */
export function mergeFollowUpResolution(params: {
  followUpText: string;
  sourceTurn: number;
  existingItems: VerifiedItem[];
  existingBrief: CompiledBriefData;
  existingQuestions?: RawClientQuestion[];
  editedFields: EditedFieldsMap;
  followUpExtraction: RawLLMExtraction;
}): {
  items: VerifiedItem[];
  followUpVagueHits: VagueTermHit[];
  compiledBrief: CompiledBriefData;
  clientQuestions: RawClientQuestion[];
  readinessScore: number;
  readinessBand: ReadinessBand;
} {
  const followUpVagueHits = detectVagueTerms(params.followUpText);

  const verifiedNewItems: VerifiedItem[] = params.followUpExtraction.items
    .filter((i) => i.status !== "missing")
    .map((item) => {
      const match = verifyQuoteSpan(params.followUpText, item.verbatimQuote);
      const unverifiedCitation = !match.matched;
      const finalStatus =
        item.status === "confirmed" && unverifiedCitation ? "unclear" : item.status;

      const overlappingVague =
        match.startOffset !== null && match.endOffset !== null
          ? followUpVagueHits
              .filter(
                (v) =>
                  v.startOffset < match.endOffset! &&
                  v.endOffset > match.startOffset!
              )
              .map((v) => v.term)
          : [];

      return {
        ...item,
        id: `turn${params.sourceTurn}-${item.id}`,
        status: finalStatus,
        reason: unverifiedCitation
          ? `${item.reason ? item.reason + " " : ""}[Auto-downgraded: quote not found verbatim in follow-up reply]`
          : `${item.reason ? item.reason + " " : ""}(From Follow-up #${params.sourceTurn})`,
        startOffset: match.startOffset,
        endOffset: match.endOffset,
        unverifiedCitation,
        vagueTerms: overlappingVague,
        userConfirmed: false,
        sourceTurn: params.sourceTurn,
      };
    });

  const newlyConfirmedDims = new Set(
    verifiedNewItems.filter((i) => i.status === "confirmed").map((i) => i.dimension)
  );

  const keptExisting = params.existingItems.filter((item) => {
    if (item.userConfirmed || item.status === "confirmed") return true;
    return !newlyConfirmedDims.has(item.dimension);
  });

  const mergedItems = [...keptExisting, ...verifiedNewItems];

  let updatedBrief = { ...params.existingBrief };
  for (const item of verifiedNewItems) {
    if (item.status === "confirmed") {
      updatedBrief = applyDimensionToBrief(
        updatedBrief,
        item.dimension,
        item.detail,
        params.editedFields
      );
    }
  }

  const unresolvedDims = new Set(
    mergedItems.filter((i) => i.status !== "confirmed").map((i) => i.dimension)
  );

  // Preserve unanswered existing questions on still-unresolved dimensions, then append new ones
  const preservedQuestions = (params.existingQuestions ?? []).filter((q) =>
    unresolvedDims.has(q.dimension)
  );
  const seenQuestions = new Set(
    preservedQuestions.map((q) => q.question.trim().toLowerCase())
  );
  const newQuestions = params.followUpExtraction.clientQuestions.filter(
    (q) =>
      unresolvedDims.has(q.dimension) &&
      !seenQuestions.has(q.question.trim().toLowerCase())
  );

  const clientQuestions = [...preservedQuestions, ...newQuestions];
  const readiness = computeReadinessScore(mergedItems);

  return {
    items: mergedItems,
    followUpVagueHits,
    compiledBrief: updatedBrief,
    clientQuestions,
    readinessScore: readiness.score,
    readinessBand: readiness.band,
  };
}
