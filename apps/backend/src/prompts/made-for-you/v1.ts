/**
 * @file apps/backend/src/prompts/made-for-you/v1.ts
 * @description Made-for-You lesson prompt v1 (Epic 44 / Story 44-03). Asks the generator for `targetCount` items as
 *   `{ items: [{ kind, contentId, text }] }` JSON. Vocabulary items must reuse a `contentId` from the learner's studied
 *   list (`allowedWordIds`). The Content-Guardian rechecks every id against the content store and the studied set, so
 *   the prompt constraint is advisory and the Guardian is the gate.
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

/** The fewest and most items one generation may return. Mirrors the route's `targetCount` bounds (1..10). */
const MAX_ITEMS = 10;

export interface MadeForYouPromptInput {
  /** The number of items the learner asked for (1..10). */
  targetCount: number;
  /** The learner's focus, or null for a mix of vocabulary and grammar. */
  focus: "vocab" | "grammar" | null;
  /** The `Word.id` values the learner has studied, sorted. Vocabulary items must come from this list. */
  allowedWordIds: readonly string[];
}

export interface MadeForYouPromptItem {
  kind: "word" | "grammar";
  contentId: string;
  text: string;
}

export interface MadeForYouPromptOutput {
  items: MadeForYouPromptItem[];
}

export const madeForYouOutputSchema = z.object({
  items: z
    .array(
      z.object({
        kind: z.enum(["word", "grammar"]),
        contentId: z.string(),
        text: z.string(),
      }),
    )
    .min(1)
    .max(MAX_ITEMS),
});

export const madeForYouV1 = definePrompt<MadeForYouPromptInput, MadeForYouPromptOutput>({
  id: "made_for_you",
  version: "v1",
  task: "made_for_you",
  schema: madeForYouOutputSchema,
  schemaName: "made_for_you.v1",
  defaults: {
    maxTokens: 1024,
    timeoutMs: 15000,
  },
  build(input: MadeForYouPromptInput): string {
    const focusLine =
      input.focus === null
        ? "Mix vocabulary items and grammar items."
        : input.focus === "vocab"
          ? "Use vocabulary items only."
          : "Use grammar items only.";
    const allowed =
      input.allowedWordIds.length === 0
        ? "The learner has no studied vocabulary yet; use grammar items only."
        : `Vocabulary items must use a contentId from this list and no other: ${input.allowedWordIds.join(", ")}.`;
    return `You are a Mandarin Chinese tutor building a short practice lesson from items the learner has already studied.
    Items wanted: ${input.targetCount}
    ${focusLine}
    ${allowed}
    Write each item's text in Simplified Chinese only, using plain vocabulary a beginner can follow. Do not add greetings, lists or English glosses.

Respond ONLY with a valid JSON object in this exact format:
{
  "items": [
    { "kind": "word", "contentId": "one of the allowed ids", "text": "the practice sentence" }
  ]
}

Use kind "word" or "grammar". Return exactly ${input.targetCount} items. Do not include any text before or after the JSON object.`;
  },
});
