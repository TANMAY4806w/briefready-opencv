import { RawLLMExtractionSchema, type RawLLMExtraction } from "@/types/brief";
import {
  callGemini,
  callGroq,
  callOpenRouter,
  type ProviderName,
} from "./providers";

function extractJsonObject(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function parseAndValidate(rawJson: string): RawLLMExtraction {
  const parsed = JSON.parse(extractJsonObject(rawJson));
  return RawLLMExtractionSchema.parse(parsed);
}

const PROVIDER_CHAIN: Array<{
  name: ProviderName;
  envKey: string;
  fn: (rawText: string, repairHint?: string) => Promise<string>;
}> = [
  { name: "groq", envKey: "GROQ_API_KEY", fn: callGroq },
  { name: "openrouter", envKey: "OPENROUTER_API_KEY", fn: callOpenRouter },
  { name: "gemini", envKey: "GEMINI_API_KEY", fn: callGemini },
];

export async function extractWithFallback(rawText: string): Promise<{
  extraction: RawLLMExtraction;
  providerUsed: ProviderName;
  latencyMs: number;
}> {
  const start = Date.now();
  const errors: string[] = [];

  for (const provider of PROVIDER_CHAIN) {
    if (!process.env[provider.envKey]) {
      errors.push(`${provider.name}: missing ${provider.envKey}`);
      continue;
    }

    try {
      const firstRaw = await provider.fn(rawText);
      try {
        const extraction = parseAndValidate(firstRaw);
        return {
          extraction,
          providerUsed: provider.name,
          latencyMs: Date.now() - start,
        };
      } catch (schemaErr) {
        // 1 schema-repair retry on the same provider
        const hint =
          schemaErr instanceof Error ? schemaErr.message.slice(0, 120) : "invalid JSON";
        const retryRaw = await provider.fn(rawText, hint);
        const extraction = parseAndValidate(retryRaw);
        return {
          extraction,
          providerUsed: provider.name,
          latencyMs: Date.now() - start,
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${provider.name}: ${msg}`);
    }
  }

  throw new Error(`All LLM providers failed: ${errors.join(" | ")}`);
}
