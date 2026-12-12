import { describe, expect, it } from "vitest";
import { applyArchetypeLens } from "@/lib/provenance/archetypeCheck";
import type { RawClientQuestion, VerifiedItem } from "@/types/brief";

const BASE_ITEM: VerifiedItem = {
  id: "1",
  dimension: "features",
  label: "Contact Form",
  detail: "Contact form",
  status: "confirmed",
  verbatimQuote: "contact form",
  startOffset: 0,
  endOffset: 12,
  unverifiedCitation: false,
  vagueTerms: [],
  userConfirmed: false,
};

describe("Project-Type Archetype Lenses", () => {
  it("keeps items unchanged for general lens", () => {
    const res = applyArchetypeLens({
      archetype: "general",
      items: [BASE_ITEM],
      questions: [],
    });
    expect(res.items).toHaveLength(1);
    expect(res.questions).toHaveLength(0);
  });

  it("flags Marketing Website missing checks when absent", () => {
    const res = applyArchetypeLens({
      archetype: "marketing_website",
      items: [BASE_ITEM],
      questions: [],
    });
    const labels = res.items.map((i) => i.label);
    expect(labels).toContain("Page Count & Sitemap");
    expect(labels).toContain("CMS, Domain & Hosting Ownership");
    expect(labels).toContain("Copywriting & Brand Media");
    expect(res.questions.length).toBe(3);
  });

  it("skips checks already covered by confirmed items", () => {
    const pagesConfirmed: VerifiedItem = {
      ...BASE_ITEM,
      id: "2",
      dimension: "deliverables",
      label: "5-Page Website",
      detail: "5 pages: Home, About, Contact",
      verbatimQuote: "5-page",
    };
    const res = applyArchetypeLens({
      archetype: "marketing_website",
      items: [BASE_ITEM, pagesConfirmed],
      questions: [] as RawClientQuestion[],
    });
    const labels = res.items.map((i) => i.label);
    expect(labels).not.toContain("Page Count & Sitemap");
    expect(labels).toContain("CMS, Domain & Hosting Ownership");
  });

  it("flags Web/Mobile App auth & integration checks", () => {
    const res = applyArchetypeLens({
      archetype: "web_mobile_app",
      items: [BASE_ITEM],
      questions: [],
    });
    const labels = res.items.map((i) => i.label);
    expect(labels).toContain("User Roles & Authentication");
    expect(labels).toContain("Third-Party APIs & Payment Gateways");
    expect(labels).toContain("Target Platforms (Web / iOS / Android)");
  });
});
