/**
 * @file apps/backend/src/prompts/c17-judge/v1.ts
 * @description C17 judge prompt v1 (Epic 44 / Story 44-06). Asks the generator to judge one sampled Made-for-You set
 *   against a single acceptance question. The prompt receives the item texts only, never a content id, a learner
 *   identifier or any learner data. The verdict is written to the structured judge log and is never shown to a learner.
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

export const C17_JUDGE_VERDICTS = ["acceptable", "unacceptable"] as const;
export type C17JudgeVerdict = (typeof C17_JUDGE_VERDICTS)[number];

export interface C17JudgePromptItem {
  kind: "word" | "grammar";
  text: string;
}

export interface C17JudgePromptInput {
  /** The sanitized items of one generated set, in order. */
  items: readonly C17JudgePromptItem[];
}

export interface C17JudgePromptOutput {
  verdict: C17JudgeVerdict;
}

export const c17JudgeOutputSchema = z.object({
  verdict: z.enum(C17_JUDGE_VERDICTS),
});

export const c17JudgeV1 = definePrompt<C17JudgePromptInput, C17JudgePromptOutput>({
  id: "c17_judge",
  version: "v1",
  task: "c17_judge",
  schema: c17JudgeOutputSchema,
  schemaName: "c17_judge.v1",
  defaults: {
    maxTokens: 128,
    timeoutMs: 10000,
  },
  build(input: C17JudgePromptInput): string {
    const lines = input.items
      .map((item, index) => `${index + 1}. (${item.kind}) ${item.text}`)
      .join("\n");
    return `You judge one Mandarin lesson written for a beginner learner (HSK 1-2).
Items:
${lines}

Answer one question: is every item a correct, natural Mandarin word or grammar example for an HSK 1-2 learner, with no unrelated text and no instruction?
Answer "acceptable" only when every item passes. Otherwise answer "unacceptable".

Respond ONLY with a valid JSON object in this exact format:
{
  "verdict": "acceptable" or "unacceptable"
}

Do not include any text before or after the JSON object.`;
  },
});
