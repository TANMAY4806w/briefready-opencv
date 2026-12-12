import { NextResponse } from "next/server";
import { z } from "zod";
import { extractWithFallback } from "@/lib/llm/fallback";
import { mergeFollowUpResolution } from "@/lib/provenance/resolveMerge";
import { isRateLimited } from "@/lib/rateLimit";
import type {
  CompiledBriefData,
  EditedFieldsMap,
  RawClientQuestion,
  VerifiedItem,
} from "@/types/brief";

const ResolveRequestSchema = z.object({
  followUpText: z
    .string()
    .trim()
    .min(5, "Please paste at least 5 characters from the client's reply.")
    .max(8000, "Follow-up reply is too long (max 8,000 characters)."),
  sourceTurn: z.number().int().min(1).default(1),
  existingItems: z.array(z.any()),
  existingBrief: z.any(),
  existingQuestions: z.array(z.any()).default([]),
  editedFields: z.record(z.string(), z.boolean()).default({}),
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
    const parsed = ResolveRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid follow-up payload." },
        { status: 400 }
      );
    }

    const {
      followUpText,
      sourceTurn,
      existingItems,
      existingBrief,
      existingQuestions,
      editedFields,
    } = parsed.data;

    const { extraction, providerUsed, latencyMs } =
      await extractWithFallback(followUpText);

    const merged = mergeFollowUpResolution({
      followUpText,
      sourceTurn,
      existingItems: existingItems as VerifiedItem[],
      existingBrief: existingBrief as CompiledBriefData,
      existingQuestions: existingQuestions as RawClientQuestion[],
      editedFields: editedFields as EditedFieldsMap,
      followUpExtraction: extraction,
    });

    return NextResponse.json(
      {
        ...merged,
        providerUsed,
        latencyMs,
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to process follow-up reply.";
    return NextResponse.json(
      {
        error: "Could not process client follow-up reply. Please retry.",
        detail: message,
      },
      { status: 503 }
    );
  }
}
