import { describe, expect, it } from "vitest";
import { verifyQuoteSpan } from "@/lib/provenance/matcher";
import { detectVagueTerms } from "@/lib/provenance/vagueDetector";
import { applyProvenanceGate } from "@/lib/provenance/gate";
import { computeReadinessScore } from "@/lib/provenance/readinessScore";
import type { RawLLMExtraction, VerifiedItem } from "@/types/brief";

describe("Provenance Matcher (Component Edge Cases)", () => {
  it("matches exact substrings and returns accurate offsets", () => {
    const raw = "Build a website with class schedule and contact form.";
    const res = verifyQuoteSpan(raw, "class schedule and contact form");
    expect(res.matched).toBe(true);
    expect(raw.slice(res.startOffset!, res.endOffset!)).toBe(
      "class schedule and contact form"
    );
  });

  it("handles smart quotes, newlines, and extra whitespace in Pass 2", () => {
    const raw = "We need a \u201cmodern\u201d\n  website   quickly.";
    const res = verifyQuoteSpan(raw, '"modern" website quickly');
    expect(res.matched).toBe(true);
    expect(res.startOffset).not.toBeNull();
    expect(res.endOffset).not.toBeNull();
  });

  it("handles emojis and unicode text without corrupting offsets", () => {
    const raw = "Hi \u{1F44B} need a booking form and payment page by 20th Dec.";
    const res = verifyQuoteSpan(raw, "booking form and payment page");
    expect(res.matched).toBe(true);
    expect(raw.slice(res.startOffset!, res.endOffset!)).toBe(
      "booking form and payment page"
    );
  });

  it("returns matched=false for null, empty, or fabricated quotes", () => {
    const raw = "Build a modern website quickly.";
    expect(verifyQuoteSpan(raw, null).matched).toBe(false);
    expect(verifyQuoteSpan(raw, "   ").matched).toBe(false);
    expect(verifyQuoteSpan(raw, "5-page React site with Stripe").matched).toBe(
      false
    );
  });
});

describe("Vague-Term Detector (Lexicon Recall)", () => {
  it("flags subjective words, approximate budgets, and reference-app comparisons", () => {
    const raw =
      "Need a modern, simple site like Airbnb, budget around 50k, launch ASAP, etc.";
    const hits = detectVagueTerms(raw);
    const terms = hits.map((h) => h.term.toLowerCase());
    expect(terms).toContain("modern");
    expect(terms).toContain("simple");
    expect(terms).toContain("like airbnb");
    expect(terms).toContain("around 50k");
    expect(terms).toContain("asap");
    expect(terms).toContain("etc.");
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
          verbatimQuote: "5-page website",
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

  it("computes Ready to Quote (>=80) when all 6 dimensions are confirmed", () => {
    const dims: VerifiedItem["dimension"][] = [
      "deliverables",
      "features",
      "timeline",
      "constraints_budget",
      "content_ownership",
      "definition_of_done",
    ];
    const items: VerifiedItem[] = dims.map((dim, idx) => ({
      id: `i-${idx}`,
      dimension: dim,
      label: dim,
      detail: "Confirmed",
      status: "confirmed",
      verbatimQuote: "exact",
      startOffset: 0,
      endOffset: 5,
      unverifiedCitation: false,
      vagueTerms: [],
      userConfirmed: false,
    }));
    const readiness = computeReadinessScore(items);
    expect(readiness.score).toBe(100);
    expect(readiness.band).toBe("Ready to Quote");
  });
});
