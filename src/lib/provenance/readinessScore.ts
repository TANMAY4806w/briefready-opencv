import type {
  BriefDimension,
  ReadinessBand,
  VerifiedItem,
} from "@/types/brief";

const ALL_DIMENSIONS: BriefDimension[] = [
  "deliverables",
  "features",
  "timeline",
  "constraints_budget",
  "content_ownership",
  "definition_of_done",
];

/**
 * Computes a deterministic 0-100 Scope Readiness Score across the 6 core brief dimensions.
 * Confirmed = 1.0, Mixed Confirmed+Unclear = 0.65, Unclear = 0.4, Missing = 0.0.
 */
export function computeReadinessScore(items: VerifiedItem[]): {
  score: number;
  band: ReadinessBand;
} {
  let total = 0;

  for (const dim of ALL_DIMENSIONS) {
    const dimItems = items.filter((item) => item.dimension === dim);
    if (dimItems.length === 0) {
      total += 0;
      continue;
    }

    const hasConfirmed = dimItems.some((i) => i.status === "confirmed");
    const hasUnclear = dimItems.some((i) => i.status === "unclear");
    const allMissing = dimItems.every((i) => i.status === "missing");

    if (allMissing) {
      total += 0;
    } else if (hasConfirmed && !hasUnclear) {
      total += 1.0;
    } else if (hasConfirmed && hasUnclear) {
      total += 0.65;
    } else {
      total += 0.4;
    }
  }

  const score = Math.round((total / ALL_DIMENSIONS.length) * 100);
  const band: ReadinessBand =
    score >= 80 ? "Ready to Quote" : score >= 45 ? "Clarify First" : "High Risk";

  return { score, band };
}
