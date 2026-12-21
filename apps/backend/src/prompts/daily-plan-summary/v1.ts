/**
 * @file apps/backend/src/prompts/daily-plan-summary/v1.ts
 * @description Daily-plan summary prompt v1 (Epic 44 / Story 44-04). Asks the generator for one short English line that
 *   rephrases the rule plan's task counts. The prompt receives only counts and a flag, never a content id, so the
 *   model has no vocabulary to invent from. The daily-plan Guardian checks the reply's text and its numbers.
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

/** The longest summary line the prompt asks for. The Guardian enforces the same bound. */
export const DAILY_PLAN_SUMMARY_PROMPT_MAX_CHARS = 200;

export interface DailyPlanSummaryPromptInput {
  /** Due review items the rule scheduler counted for today. */
  reviewDueCount: number;
  /** New words the rule scheduler scheduled for today. */
  newWordsCount: number;
  /** True when the learner can build a Made-for-You lesson today. */
  madeForYouAvailable: boolean;
}

export interface DailyPlanSummaryPromptOutput {
  summary: string;
}

export const dailyPlanSummaryOutputSchema = z.object({
  summary: z.string().min(1).max(DAILY_PLAN_SUMMARY_PROMPT_MAX_CHARS),
});

export const dailyPlanSummaryV1 = definePrompt<
  DailyPlanSummaryPromptInput,
  DailyPlanSummaryPromptOutput
>({
  id: "daily_plan_summary",
  version: "v1",
  task: "daily_plan_summary",
  schema: dailyPlanSummaryOutputSchema,
  schemaName: "daily_plan_summary.v1",
  defaults: {
    maxTokens: 256,
    timeoutMs: 10000,
  },
  build(input: DailyPlanSummaryPromptInput): string {
    const madeForYouLine = input.madeForYouAvailable
      ? "A Made-for-You lesson is available today."
      : "No Made-for-You lesson is available today.";
    return `You write the one-line summary for a Mandarin learner's daily practice plan.
    Review items due today: ${input.reviewDueCount}
    New words scheduled today: ${input.newWordsCount}
    ${madeForYouLine}

Write one short English sentence, at most ${DAILY_PLAN_SUMMARY_PROMPT_MAX_CHARS} characters, that tells the learner what to practise today.
Use only the numbers given above. Do not add any other number, any Chinese characters, any word the learner has not been given, or any identifier.

Respond ONLY with a valid JSON object in this exact format:
{
  "summary": "one short English sentence"
}

Do not include any text before or after the JSON object.`;
  },
});
