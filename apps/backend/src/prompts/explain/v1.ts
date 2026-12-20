/**
 * @file apps/backend/src/prompts/explain/v1.ts
 * @description Assistant Explain prompt v1 (Epic 42 / Story 42-5). Asks for a short
 *   plain-language explanation of one retrieved content item as `{ body }` JSON. The
 *   output budget is enforced by the caller (`maxTokens` 512, D7), not by this prompt.
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

export interface ExplainPromptInput {
  /** The item's surface text (glyph, pinyin, meaning, or grammar name and structure). */
  subjectText: string;
  /** The stored reference explanation for the item, when the content has one. */
  referenceExplanation: string | null;
}

export interface ExplainPromptOutput {
  body: string;
}

export const explainOutputSchema = z.object({
  body: z.string(),
});

export const explainV1 = definePrompt<ExplainPromptInput, ExplainPromptOutput>({
  id: "explain",
  version: "v1",
  task: "explain",
  schema: explainOutputSchema,
  schemaName: "explain.v1",
  defaults: {
    maxTokens: 512,
    timeoutMs: 8000,
  },
  build(input: ExplainPromptInput): string {
    const reference =
      input.referenceExplanation === null
        ? "No reference explanation is available; rely on the item itself."
        : `Reference explanation: ${input.referenceExplanation}`;
    return `You are a Mandarin Chinese tutor writing a short explanation for a learner.
    Item: ${input.subjectText}
    ${reference}
    Explain the item in plain language in at most 4 sentences. Do not add greetings or lists.

Respond ONLY with a valid JSON object in this exact format:
{
  "body": "The explanation here."
}

Do not include any text before or after the JSON object.`;
  },
});
