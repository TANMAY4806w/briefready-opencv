import { PROJECT_ARCHETYPES } from "@/data/archetypes";
import type {
  ProjectArchetype,
  RawClientQuestion,
  VerifiedItem,
} from "@/types/brief";

/**
 * Deterministically checks whether domain-specific decisions for the selected
 * ProjectArchetype are already covered by Confirmed items. Any uncovered checks
 * are surfaced as Missing ("To be confirmed") items and tailored client questions.
 */
export function applyArchetypeLens(params: {
  archetype: ProjectArchetype;
  items: VerifiedItem[];
  questions: RawClientQuestion[];
}): {
  items: VerifiedItem[];
  questions: RawClientQuestion[];
} {
  const def = PROJECT_ARCHETYPES.find((a) => a.id === params.archetype);
  if (!def || def.checks.length === 0) {
    return { items: params.items, questions: params.questions };
  }

  const confirmedCorpus = params.items
    .filter((i) => i.status === "confirmed")
    .map((i) => `${i.label} ${i.detail} ${i.verbatimQuote ?? ""}`.toLowerCase())
    .join(" ");

  const nextItems = [...params.items];
  const nextQuestions = [...params.questions];

  for (const check of def.checks) {
    const isCovered = check.keywords.some((kw) => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`\\b${escaped}\\b`, "i").test(confirmedCorpus);
    });
    if (isCovered) continue;

    // Avoid duplicating an existing item with the exact same label
    const alreadyListed = nextItems.some(
      (i) => i.label.toLowerCase() === check.label.toLowerCase()
    );
    if (!alreadyListed) {
      nextItems.push({
        id: check.id,
        dimension: check.dimension,
        label: check.label,
        detail: "To be confirmed",
        status: "missing",
        verbatimQuote: null,
        reason: `${def.name} lens: not confirmed in the request.`,
        startOffset: null,
        endOffset: null,
        unverifiedCitation: false,
        vagueTerms: [],
        userConfirmed: false,
      });
    }

    const questionExists = nextQuestions.some(
      (q) =>
        q.question.toLowerCase() === check.question.toLowerCase() ||
        q.id === `q-${check.id}`
    );
    if (!questionExists) {
      nextQuestions.push({
        id: `q-${check.id}`,
        priority: check.priority,
        dimension: check.dimension,
        question: check.question,
        reason: check.reason,
      });
    }
  }

  return { items: nextItems, questions: nextQuestions };
}
