import type { RawClientQuestion } from "@/types/brief";

export type QuestionTone = "concise" | "friendly" | "formal";

/**
 * Formats prioritised client questions into a copy-ready message in the chosen tone.
 */
export function formatClientQuestions(
  questions: RawClientQuestion[],
  tone: QuestionTone
): string {
  if (questions.length === 0) {
    return "All core project requirements are confirmed. No open questions remain.";
  }

  const lines = questions.map(
    (q, i) => `${i + 1}. [${q.priority}] ${q.question}`
  );

  if (tone === "concise") {
    return ["Clarifications needed before quoting:", "", ...lines].join("\n");
  }

  if (tone === "friendly") {
    return [
      "Hi! Thanks for sharing the project details. Before we lock in the scope and timeline, could you please clarify a few quick points?",
      "",
      ...lines,
      "",
      "Once you confirm these, we can share a clear plan and estimate right away!",
    ].join("\n");
  }

  return [
    "Dear Client,",
    "",
    "Thank you for your project inquiry. To ensure accurate scoping, deliverables alignment, and timeline estimation, please confirm the following items prior to kickoff:",
    "",
    ...lines,
    "",
    "Best regards,",
  ].join("\n");
}
