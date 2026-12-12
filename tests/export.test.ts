import { describe, expect, it } from "vitest";
import { formatClientQuestions } from "@/lib/export/formatQuestions";
import type { RawClientQuestion } from "@/types/brief";

const SAMPLE_QS: RawClientQuestion[] = [
  {
    id: "q1",
    priority: "P0",
    dimension: "timeline",
    question: "What is your exact target launch date?",
    reason: "Missing deadline",
  },
];

describe("Client Question Tone Formatter", () => {
  it("formats concise, friendly, and formal tones distinctly", () => {
    const concise = formatClientQuestions(SAMPLE_QS, "concise");
    const friendly = formatClientQuestions(SAMPLE_QS, "friendly");
    const formal = formatClientQuestions(SAMPLE_QS, "formal");

    expect(concise).toContain("Clarifications needed before quoting:");
    expect(friendly).toContain("could you please clarify a few quick points?");
    expect(formal).toContain("Dear Client,");
    expect(formal).toContain("Best regards,");
  });

  it("handles empty question lists cleanly", () => {
    expect(formatClientQuestions([], "friendly")).toContain(
      "All core project requirements are confirmed"
    );
  });
});
