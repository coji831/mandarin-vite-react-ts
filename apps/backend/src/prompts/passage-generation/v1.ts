/**
 * @file apps/backend/src/prompts/passage-generation/v1.ts
 * @description Passage generation prompt v1 (Epic 34 / Story 34-4). Moves the
 *   ReadersService prompt template + word-count table here unchanged; schema
 *   validates `{ sentences: [{ index: int >= 0, text: string >= 1 }] }`;
 *   `maxTokens 1024`, `timeoutMs 30000`; no deterministic fallback text (the
 *   controller keeps its 502 GENERATION_ERROR).
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";

export interface PassageGenerationInput {
  topic: string;
  hskLevel: number;
}

export interface PassageSentence {
  index: number;
  text: string;
}

export interface PassageGenerationOutput {
  sentences: PassageSentence[];
}

const passageSentenceSchema = z.object({
  index: z.number().int().min(0),
  text: z.string().min(1),
});

export const passageGenerationOutputSchema = z.object({
  sentences: z.array(passageSentenceSchema),
});

function wordCountForLevel(hskLevel: number): number {
  const counts: Record<number, number> = {
    1: 30,
    2: 50,
    3: 80,
    4: 120,
    5: 150,
    6: 200,
  };
  return counts[hskLevel] ?? 50;
}

export const passageGenerationV1 = definePrompt<PassageGenerationInput, PassageGenerationOutput>({
  id: "passage_generation",
  version: "v1",
  task: "passage_generation",
  schema: passageGenerationOutputSchema,
  schemaName: "passage_generation.v1",
  defaults: {
    maxTokens: 1024,
    timeoutMs: 30000,
  },
  build(input: PassageGenerationInput): string {
    const { topic, hskLevel } = input;
    return `You are a Chinese language teacher creating a graded reading passage.

Topic: ${topic}
Target HSK Level: ${hskLevel}

Guidelines:
- Use vocabulary appropriate for HSK ${hskLevel} level (approximately ${wordCountForLevel(hskLevel)} words)
- Write 5-8 sentences in simplified Chinese characters
- Keep sentences short and grammatically simple
- Include some higher-level vocabulary (HSK ${Math.min(hskLevel + 1, 6)}) for challenge

Respond ONLY with a valid JSON object in this exact format:
{
  "sentences": [
    { "index": 0, "text": "First sentence。" },
    { "index": 1, "text": "Second sentence。" }
  ]
}

Do not include any text before or after the JSON object.`;
  },
});
