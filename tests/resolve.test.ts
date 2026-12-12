import { describe, expect, it } from "vitest";
import {
  mergeFollowUpResolution,
  resolveItemInline,
} from "@/lib/provenance/resolveMerge";
import type {
  CompiledBriefData,
  RawClientQuestion,
  RawLLMExtraction,
  VerifiedItem,
} from "@/types/brief";

const BASE_ITEMS: VerifiedItem[] = [
  {
    id: "1",
    dimension: "features",
    label: "Contact Form",
    detail: "Contact form",
    status: "confirmed",
    verbatimQuote: "contact form",
    startOffset: 10,
    endOffset: 22,
    unverifiedCitation: false,
    vagueTerms: [],
    userConfirmed: false,
  },
  {
    id: "missing-timeline",
    dimension: "timeline",
    label: "Timeline & Target Deadline",
    detail: "To be confirmed",
    status: "missing",
    verbatimQuote: null,
    startOffset: null,
    endOffset: null,
    unverifiedCitation: false,
    vagueTerms: [],
    userConfirmed: false,
  },
  {
    id: "missing-constraints_budget",
    dimension: "constraints_budget",
    label: "Budget",
    detail: "To be confirmed",
    status: "missing",
    verbatimQuote: null,
    startOffset: null,
    endOffset: null,
    unverifiedCitation: false,
    vagueTerms: [],
    userConfirmed: false,
  },
];

const BASE_BRIEF: CompiledBriefData = {
  projectGoal: "My custom edited goal",
  deliverablesChecklist: [{ id: "d1", item: "Website", status: "confirmed" }],
  functionalRequirements: ["Contact form"],
  timelineMilestones: "To be confirmed",
  constraintsOwnership: "To be confirmed",
  definitionOfDone: "To be confirmed",
};

const BASE_QUESTIONS: RawClientQuestion[] = [
  {
    id: "q1",
    priority: "P0",
    dimension: "timeline",
    question: "When is the target launch date?",
    reason: "Missing deadline",
  },
];

describe("Inline Clarification & Follow-Up Resolution", () => {
  it("resolves an item inline, updates brief & questions, and boosts Readiness Score", () => {
    const res = resolveItemInline({
      items: BASE_ITEMS,
      compiledBrief: BASE_BRIEF,
      questions: BASE_QUESTIONS,
      editedFields: { projectGoal: true },
      itemId: "missing-timeline",
      resolutionText: "Launch by 20th December",
    });

    const timeline = res.items.find((i) => i.id === "missing-timeline")!;
    expect(timeline.status).toBe("confirmed");
    expect(timeline.userConfirmed).toBe(true);
    expect(res.compiledBrief.timelineMilestones).toBe("Launch by 20th December");
    expect(res.compiledBrief.projectGoal).toBe("My custom edited goal");
    expect(res.questions).toHaveLength(0);
    expect(res.readinessScore).toBeGreaterThan(20);
  });

  it("protects manual User-Confirmed fields and auto-downgrades fabricated follow-up quotes", () => {
    const followUpText = "Target launch is 20th December and budget is $1,500.";
    const mockFollowUp: RawLLMExtraction = {
      items: [
        {
          id: "f1",
          dimension: "timeline",
          label: "Launch Date",
          detail: "20th December",
          status: "confirmed",
          verbatimQuote: "20th December",
        },
        {
          id: "f2",
          dimension: "constraints_budget",
          label: "Budget",
          detail: "$5,000 fixed",
          status: "confirmed",
          verbatimQuote: "$5,000 fixed", // fabricated!
        },
      ],
      clientQuestions: [],
      compiledBrief: {
        projectGoal: "AI tried to overwrite goal",
        deliverablesChecklist: [],
        functionalRequirements: [],
        timelineMilestones: "20th December",
        constraintsOwnership: "$5,000",
        definitionOfDone: "To be confirmed",
      },
    };

    const merged = mergeFollowUpResolution({
      followUpText,
      sourceTurn: 1,
      existingItems: BASE_ITEMS,
      existingBrief: { ...BASE_BRIEF, timelineMilestones: "Manually locked date" },
      existingQuestions: [
        ...BASE_QUESTIONS,
        {
          id: "q2-budget",
          priority: "P0",
          dimension: "constraints_budget",
          question: "What is your fixed budget?",
          reason: "Missing budget",
        },
      ],
      editedFields: { projectGoal: true, timelineMilestones: true },
      followUpExtraction: mockFollowUp,
    });

    // Protected manual edits must NEVER be overwritten
    expect(merged.compiledBrief.projectGoal).toBe("My custom edited goal");
    expect(merged.compiledBrief.timelineMilestones).toBe("Manually locked date");

    // Unanswered Turn-0 question on unresolved dimension (constraints_budget) must be preserved
    expect(merged.clientQuestions.some((q) => q.id === "q2-budget")).toBe(true);
    // Answered Turn-0 question on timeline must be removed
    expect(merged.clientQuestions.some((q) => q.id === "q1")).toBe(false);

    // Verified follow-up item stays confirmed
    const f1 = merged.items.find((i) => i.id === "turn1-f1")!;
    expect(f1.status).toBe("confirmed");

    // Fabricated follow-up quote is auto-downgraded
    const f2 = merged.items.find((i) => i.id === "turn1-f2")!;
    expect(f2.status).toBe("unclear");
    expect(f2.unverifiedCitation).toBe(true);
  });

  it("detects vague terms inside follow-up replies", () => {
    const merged = mergeFollowUpResolution({
      followUpText: "Make it modern and launch ASAP.",
      sourceTurn: 1,
      existingItems: BASE_ITEMS,
      existingBrief: BASE_BRIEF,
      existingQuestions: BASE_QUESTIONS,
      editedFields: {},
      followUpExtraction: {
        items: [],
        clientQuestions: [],
        compiledBrief: BASE_BRIEF,
      },
    });
    const terms = merged.followUpVagueHits.map((v) => v.term.toLowerCase());
    expect(terms).toContain("modern");
    expect(terms).toContain("asap");
  });
});
