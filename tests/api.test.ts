import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/analyze/route";
import { extractWithFallback } from "@/lib/llm/fallback";

const VALID_LLM_JSON = JSON.stringify({
  items: [
    {
      id: "1",
      dimension: "features",
      label: "Contact Form",
      detail: "Include a contact form.",
      status: "confirmed",
      verbatimQuote: "contact form",
    },
  ],
  clientQuestions: [
    {
      id: "q1",
      priority: "P0",
      dimension: "timeline",
      question: "What is your exact target launch date?",
      reason: "Replaces vague timeline.",
    },
  ],
  compiledBrief: {
    projectGoal: "Website with contact form",
    deliverablesChecklist: [
      { id: "d1", item: "Contact form", status: "confirmed" },
    ],
    functionalRequirements: ["Contact form"],
    timelineMilestones: "To be confirmed",
    constraintsOwnership: "To be confirmed",
    definitionOfDone: "To be confirmed",
  },
});

describe("API Route & Multi-LLM Fallback (Component Edge Cases)", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      GEMINI_API_KEY: "test-gemini",
      GROQ_API_KEY: "test-groq",
      OPENROUTER_API_KEY: "test-openrouter",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("rejects inputs shorter than 15 characters with HTTP 400", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify({ rawText: "hi" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects inputs longer than 12,000 characters with HTTP 400", async () => {
    const req = new Request("http://localhost/api/analyze", {
      method: "POST",
      body: JSON.stringify({ rawText: "a".repeat(12005) }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("repairs malformed JSON with 1 retry on the same provider", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "{bad json" } }],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: VALID_LLM_JSON } }],
          }),
          { status: 200 }
        )
      );

    const result = await extractWithFallback(
      "We need a modern website with a contact form."
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.providerUsed).toBe("groq");
  });

  it("falls back across Groq -> OpenRouter -> Gemini on errors", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Rate limited", { status: 429 }))
      .mockResolvedValueOnce(new Response("Server error", { status: 500 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [{ content: { parts: [{ text: VALID_LLM_JSON }] } }],
          }),
          { status: 200 }
        )
      );

    const result = await extractWithFallback(
      "We need a modern website with a contact form."
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(result.providerUsed).toBe("gemini");
    expect(result.extraction.items[0].label).toBe("Contact Form");
  });
});
