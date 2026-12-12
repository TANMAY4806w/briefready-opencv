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
 * Within each dimension, items are averaged (Confirmed = 1.0, Unclear = 0.4, Missing = 0.0)
 * so resolving any Unclear or Missing item always increases the score monotonically.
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

    const dimSum = dimItems.reduce((acc, item) => {
      if (item.status === "confirmed") return acc + 1.0;
      if (item.status === "unclear") return acc + 0.4;
      return acc;
    }, 0);

    total += dimSum / dimItems.length;
  }

  const score = Math.round((total / ALL_DIMENSIONS.length) * 100);
  const band: ReadinessBand =
    score >= 80 ? "Ready to Quote" : score >= 45 ? "Clarify First" : "High Risk";

  return { score, band };
}
