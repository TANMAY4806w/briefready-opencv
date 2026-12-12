import { NextResponse } from "next/server";
import { z } from "zod";
import { extractWithFallback } from "@/lib/llm/fallback";
import { applyProvenanceGate } from "@/lib/provenance/gate";
import { applyArchetypeLens } from "@/lib/provenance/archetypeCheck";
import { computeReadinessScore } from "@/lib/provenance/readinessScore";
import { isRateLimited } from "@/lib/rateLimit";
import { ProjectArchetypeSchema, type AnalyzeResponse } from "@/types/brief";

const RequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(15, "Please paste at least 15 characters describing a project request.")
    .max(12000, "Project request is too long (maximum 12,000 characters)."),
  archetype: ProjectArchetypeSchema.default("general"),
});

export async function POST(req: Request) {
  try {
    if (isRateLimited(req)) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Invalid request payload.";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const { rawText, archetype } = parsed.data;
    const { extraction, providerUsed, latencyMs } =
      await extractWithFallback(rawText);

    const gated = applyProvenanceGate(rawText, extraction);
    const lensed = applyArchetypeLens({
      archetype,
      items: gated.items,
      questions: extraction.clientQuestions,
    });
    const readiness = computeReadinessScore(lensed.items);

    const response: AnalyzeResponse = {
      requestId: crypto.randomUUID(),
      rawText,
      archetype,
      providerUsed,
      latencyMs,
      readinessScore: readiness.score,
      readinessBand: readiness.band,
      items: lensed.items,
      vagueHits: gated.vagueHits,
      clientQuestions: lensed.questions,
      compiledBrief: gated.compiledBrief,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to analyze project request.";
    return NextResponse.json(
      {
        error:
          "All AI providers are temporarily busy or unreachable. Please retry.",
        detail: message,
      },
      { status: 503 }
    );
  }
}
