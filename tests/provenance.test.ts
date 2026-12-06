import { describe, expect, it } from "vitest";
import { verifyQuoteSpan } from "@/lib/provenance/matcher";
import { detectVagueTerms } from "@/lib/provenance/vagueDetector";
import { applyProvenanceGate } from "@/lib/provenance/gate";
import { computeReadinessScore } from "@/lib/provenance/readinessScore";
import type { RawLLMExtraction } from "@/types/brief";

describe("Provenance Matcher", () => {
  it("matches exact substrings and returns accurate offsets", () => {
    const raw = "Build a website with class schedule and contact form.";
    const res = verifyQuoteSpan(raw, "class schedule and contact form");
    expect(res.matched).toBe(true);
    expect(raw.slice(res.startOffset!, res.endOffset!)).toBe(
      "class schedule and contact form"
    );
  });

  it("handles smart quotes and extra whitespace in Pass 2", () => {
    const raw = "We need a \u201cmodern\u201d   website   quickly.";
    const res = verifyQuoteSpan(raw, '"modern" website quickly');
    expect(res.matched).toBe(true);
    expect(res.startOffset).not.toBeNull();
    expect(res.endOffset).not.toBeNull();
  });

  it("returns matched=false for fabricated quotes", () => {
    const raw = "Build a modern website quickly.";
    const res = verifyQuoteSpan(raw, "5-page React site with Stripe");
    expect(res.matched).toBe(false);
    expect(res.startOffset).toBeNull();
  });
});

describe("Vague-Term Detector", () => {
  it("flags common vague words with exact offsets", () => {
    const raw = "Need a modern, simple website ASAP.";
    const hits = detectVagueTerms(raw);
    const terms = hits.map((h) => h.term.toLowerCase());
    expect(terms).toContain("modern");
    expect(terms).toContain("simple");
    expect(terms).toContain("asap");
  });
});

describe("Deterministic Provenance Gate & Readiness Score", () => {
  it("auto-downgrades confirmed items with fabricated quotes and locks missing items", () => {
    const raw = "Hi, we need a modern website quickly with a contact form.";
    const mockLLM: RawLLMExtraction = {
      items: [
        {
          id: "1",
          dimension: "features",
          label: "Contact Form",
          detail: "Website must include a contact form.",
          status: "confirmed",
          verbatimQuote: "contact form",
        },
        {
          id: "2",
          dimension: "deliverables",
          label: "5 Pages",
          detail: "5-page website",
          status: "confirmed",
          verbatimQuote: "5-page website", // fabricated!
        },
      ],
      clientQuestions: [],
      compiledBrief: {
        projectGoal: "Build a website with a contact form",
        deliverablesChecklist: [
          { id: "d1", item: "Contact form", status: "confirmed" },
        ],
        functionalRequirements: ["Contact form"],
        timelineMilestones: "",
        constraintsOwnership: "",
        definitionOfDone: "",
      },
    };

    const gated = applyProvenanceGate(raw, mockLLM);
    const contact = gated.items.find((i) => i.id === "1")!;
    const fabricated = gated.items.find((i) => i.id === "2")!;

    expect(contact.status).toBe("confirmed");
    expect(contact.unverifiedCitation).toBe(false);

    expect(fabricated.status).toBe("unclear");
    expect(fabricated.unverifiedCitation).toBe(true);

    expect(gated.compiledBrief.timelineMilestones).toBe("To be confirmed");
    expect(gated.items.length).toBeGreaterThanOrEqual(6);

    const readiness = computeReadinessScore(gated.items);
    expect(readiness.score).toBeLessThan(45);
    expect(readiness.band).toBe("High Risk");
  });
});
