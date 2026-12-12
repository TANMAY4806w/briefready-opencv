import { z } from "zod";

export const TriageStatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type TriageStatus = z.infer<typeof TriageStatusSchema>;

export const BriefDimensionSchema = z.enum([
  "deliverables",
  "features",
  "timeline",
  "constraints_budget",
  "content_ownership",
  "definition_of_done",
]);
export type BriefDimension = z.infer<typeof BriefDimensionSchema>;

export const QuestionPrioritySchema = z.enum(["P0", "P1", "P2"]);
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;

export const ReadinessBandSchema = z.enum([
  "Ready to Quote",
  "Clarify First",
  "High Risk",
]);
export type ReadinessBand = z.infer<typeof ReadinessBandSchema>;

export const ProjectArchetypeSchema = z.enum([
  "general",
  "marketing_website",
  "web_mobile_app",
  "ui_ux_design",
]);
export type ProjectArchetype = z.infer<typeof ProjectArchetypeSchema>;

export const RawExtractedItemSchema = z.object({
  id: z.string(),
  dimension: BriefDimensionSchema,
  label: z.string().min(1),
  detail: z.string().min(1),
  status: TriageStatusSchema,
  verbatimQuote: z.string().nullable(),
  reason: z.string().optional(),
});
export type RawExtractedItem = z.infer<typeof RawExtractedItemSchema>;

export const RawClientQuestionSchema = z.object({
  id: z.string(),
  priority: QuestionPrioritySchema,
  dimension: BriefDimensionSchema,
  question: z.string().min(1),
  reason: z.string().min(1),
});
export type RawClientQuestion = z.infer<typeof RawClientQuestionSchema>;

export const RawCompiledBriefSchema = z.object({
  projectGoal: z.string(),
  deliverablesChecklist: z.array(
    z.object({
      id: z.string(),
      item: z.string(),
      status: TriageStatusSchema,
    })
  ),
  functionalRequirements: z.array(z.string()),
  timelineMilestones: z.string(),
  constraintsOwnership: z.string(),
  definitionOfDone: z.string(),
});

export const RawLLMExtractionSchema = z.object({
  items: z.array(RawExtractedItemSchema).min(1),
  clientQuestions: z.array(RawClientQuestionSchema),
  compiledBrief: RawCompiledBriefSchema,
});
export type RawLLMExtraction = z.infer<typeof RawLLMExtractionSchema>;

export interface VerifiedItem extends RawExtractedItem {
  startOffset: number | null;
  endOffset: number | null;
  unverifiedCitation: boolean;
  vagueTerms: string[];
  userConfirmed: boolean;
  sourceTurn?: number;
}

export interface VagueTermHit {
  term: string;
  startOffset: number;
  endOffset: number;
  reason: string;
}

export interface CompiledBriefData {
  projectGoal: string;
  deliverablesChecklist: Array<{
    id: string;
    item: string;
    status: TriageStatus;
    userConfirmed?: boolean;
  }>;
  functionalRequirements: string[];
  timelineMilestones: string;
  constraintsOwnership: string;
  definitionOfDone: string;
}

export type EditedFieldsMap = Record<string, boolean>;

export interface AnalyzeResponse {
  requestId: string;
  rawText: string;
  followUpTexts?: string[];
  followUpVagueHits?: VagueTermHit[][];
  archetype?: ProjectArchetype;
  providerUsed: "gemini" | "groq" | "openrouter";
  latencyMs: number;
  readinessScore: number;
  readinessBand: ReadinessBand;
  items: VerifiedItem[];
  vagueHits: VagueTermHit[];
  clientQuestions: RawClientQuestion[];
  compiledBrief: CompiledBriefData;
  editedFields?: EditedFieldsMap;
}
