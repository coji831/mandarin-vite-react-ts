/**
 * @file apps/backend/src/prompts/index.ts
 * @description Prompt registry + `resolvePrompt` (Epic 34 / Story 34-4).
 *   Layout: `prompts/<surface>/vN.ts` registered here; a prompt text or schema
 *   change is a new `vN+1.ts` file plus the registry pointer (old files stay).
 *   `resolvePrompt(taskKey, input)` builds the prompt text for one call.
 */

import type { ZodType } from "zod";
import {
  definePrompt,
  type PromptDefinition,
  type PromptDefaults,
  type ResolvedPrompt,
} from "./define-prompt.js";
import {
  mnemonicStoryV1,
  type MnemonicStoryInput,
  type MnemonicStoryOutput,
} from "./mnemonic-story/v1.js";
import {
  quizFeedbackV1,
  type QuizFeedbackInput,
  type QuizFeedbackOutput,
} from "./quiz-feedback/v1.js";
import {
  passageGenerationV1,
  type PassageGenerationInput,
  type PassageGenerationOutput,
} from "./passage-generation/v1.js";

import { explainV1, type ExplainPromptInput, type ExplainPromptOutput } from "./explain/v1.js";
import {
  madeForYouV1,
  type MadeForYouPromptInput,
  type MadeForYouPromptOutput,
} from "./made-for-you/v1.js";
import {
  dailyPlanSummaryV1,
  type DailyPlanSummaryPromptInput,
  type DailyPlanSummaryPromptOutput,
} from "./daily-plan-summary/v1.js";
import {
  examPrepSummaryV1,
  type ExamPrepSummaryPromptInput,
  type ExamPrepSummaryPromptOutput,
} from "./exam-prep-summary/v1.js";
import { c17JudgeV1, type C17JudgePromptInput, type C17JudgePromptOutput } from "./c17-judge/v1.js";

export { definePrompt };
export type { PromptDefinition, PromptDefaults, ResolvedPrompt };
export type { ExplainPromptInput, ExplainPromptOutput } from "./explain/v1.js";
export type { MadeForYouPromptInput, MadeForYouPromptOutput } from "./made-for-you/v1.js";
export type {
  DailyPlanSummaryPromptInput,
  DailyPlanSummaryPromptOutput,
} from "./daily-plan-summary/v1.js";
export type { C17JudgePromptInput, C17JudgePromptOutput } from "./c17-judge/v1.js";
export type {
  ExamPrepSummaryPromptInput,
  ExamPrepSummaryPromptOutput,
} from "./exam-prep-summary/v1.js";

export interface PromptMap {
  mnemonic_story: PromptDefinition<MnemonicStoryInput, MnemonicStoryOutput>;
  quiz_feedback: PromptDefinition<QuizFeedbackInput, QuizFeedbackOutput>;
  passage_generation: PromptDefinition<PassageGenerationInput, PassageGenerationOutput>;
  explain: PromptDefinition<ExplainPromptInput, ExplainPromptOutput>;
  made_for_you: PromptDefinition<MadeForYouPromptInput, MadeForYouPromptOutput>;
  daily_plan_summary: PromptDefinition<DailyPlanSummaryPromptInput, DailyPlanSummaryPromptOutput>;
  c17_judge: PromptDefinition<C17JudgePromptInput, C17JudgePromptOutput>;
  exam_prep_summary: PromptDefinition<ExamPrepSummaryPromptInput, ExamPrepSummaryPromptOutput>;
}

export type PromptKey = keyof PromptMap;

export type PromptInput<K extends PromptKey> = PromptMap[K]["build"] extends (
  input: infer I,
) => string
  ? I
  : never;
export type PromptOutput<K extends PromptKey> =
  PromptMap[K]["schema"] extends ZodType<infer O> ? O : never;

/** Registered prompts (the registry pointer — newest version per task). */
export const PROMPTS: PromptMap = {
  mnemonic_story: mnemonicStoryV1,
  quiz_feedback: quizFeedbackV1,
  passage_generation: passageGenerationV1,
  explain: explainV1,
  made_for_you: madeForYouV1,
  daily_plan_summary: dailyPlanSummaryV1,
  c17_judge: c17JudgeV1,
  exam_prep_summary: examPrepSummaryV1,
};

function resolveOne<I, O>(definition: PromptDefinition<I, O>, input: I): ResolvedPrompt<O> {
  return {
    id: definition.id,
    version: definition.version,
    task: definition.task,
    text: definition.build(input),
    schema: definition.schema,
    schemaName: definition.schemaName,
    fallbackText: definition.fallbackText,
    defaults: { ...definition.defaults },
  };
}

export function resolvePrompt<K extends PromptKey>(
  key: K,
  input: PromptInput<K>,
): ResolvedPrompt<PromptOutput<K>> {
  if (!Object.prototype.hasOwnProperty.call(PROMPTS, key)) {
    throw new Error(`Failed to resolve prompt "${String(key)}"`);
  }
  const definition = PROMPTS[key] as PromptDefinition<PromptInput<K>, PromptOutput<K>>;
  return resolveOne(definition, input);
}
