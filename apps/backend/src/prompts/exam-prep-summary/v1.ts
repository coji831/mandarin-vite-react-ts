/**
 * @file apps/backend/src/prompts/exam-prep-summary/v1.ts
 * @description Exam-prep summary prompt v1 (Epic 46 / Story 46-8). Asks the generator for one short English line about a
 *   scored mock. The prompt receives only the level, the per-part split and the score numbers, never a content id, so the model
 *   has no vocabulary to invent from. The summary Guardian checks the reply's text and its numbers.
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

/** The longest summary line the prompt asks for. The Guardian enforces its own bound (200). */
export const EXAM_PREP_SUMMARY_PROMPT_MAX_CHARS = 200;

export interface ExamPrepSummaryPromptInput {
  level: number;
  /** Correct answers across the whole mock. */
  correct: number;
  /** Items across the whole mock (both parts). */
  total: number;
  /** The per-part split, listening and reading. */
  parts: ReadonlyArray<{ part: "listening" | "reading"; correct: number; total: number }>;
  /** `round(correct / total * 100)`. */
  scaledScore: number;
  /** The percent at or above which a part counts as a pass. */
  passThreshold: number;
}

export interface ExamPrepSummaryPromptOutput {
  summary: string;
}

export const examPrepSummaryOutputSchema = z.object({
  summary: z.string().min(1).max(EXAM_PREP_SUMMARY_PROMPT_MAX_CHARS),
});

export const examPrepSummaryV1 = definePrompt<
  ExamPrepSummaryPromptInput,
  ExamPrepSummaryPromptOutput
>({
  id: "exam_prep_summary",
  version: "v1",
  task: "exam_prep_summary",
  schema: examPrepSummaryOutputSchema,
  schemaName: "exam_prep_summary.v1",
  defaults: {
    maxTokens: 256,
    timeoutMs: 10000,
  },
  build(input: ExamPrepSummaryPromptInput): string {
    const split = input.parts
      .map(
        (part) =>
          `${part.part === "listening" ? "Listening" : "Reading"}: ${part.correct} of ${part.total}`,
      )
      .join("\n    ");
    return `You write the one-line result summary for a Mandarin learner's HSK mock exam (both parts, one exam).
    HSK level: ${input.level}
    Correct answers: ${input.correct} of ${input.total}
    ${split}
    Score: ${input.scaledScore} percent
    Pass line: ${input.passThreshold} percent

Write one short English sentence, at most ${EXAM_PREP_SUMMARY_PROMPT_MAX_CHARS} characters, that tells the learner how they did and what to revise next.
Use only the numbers given above. Do not add any other number, any Chinese characters, any word the learner has not been given, or any identifier.

Respond ONLY with a valid JSON object in this exact format:
{
  "summary": "one short English sentence"
}

Do not include any text before or after the JSON object.`;
  },
});
