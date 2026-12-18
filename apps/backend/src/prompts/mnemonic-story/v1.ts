/**
 * @file apps/backend/src/prompts/mnemonic-story/v1.ts
 * @description Mnemonic story prompt v1 (Epic 34 / Story 34-4). The prompt
 *   body preserves the pre-gateway instructions and asks for the structured
 *   `{ text }` JSON response; `fallbackText` is the deterministic string
 *   callers returned before (shared `DEFAULT_FALLBACK` constant).
 */

import { z } from "zod";
import { definePrompt } from "../define-prompt.js";
import { DEFAULT_FALLBACK } from "../../shared/constants/ai.js";

export interface MnemonicStoryInput {
  character: string;
  radicalIds: string[];
  classification?: string;
  phoneticComponent?: {
    glyph: string;
    pinyin: string;
    meaning: string;
  };
  etymology?: string;
  pinyin?: string;
  meaning?: string;
}

export interface MnemonicStoryOutput {
  text: string;
}

export const mnemonicStoryOutputSchema = z.object({
  text: z.string(),
});

export const mnemonicStoryV1 = definePrompt<MnemonicStoryInput, MnemonicStoryOutput>({
  id: "mnemonic_story",
  version: "v1",
  task: "mnemonic_story",
  schema: mnemonicStoryOutputSchema,
  schemaName: "mnemonic_story.v1",
  fallbackText: DEFAULT_FALLBACK,
  defaults: {
    maxTokens: 300,
    temperature: 0.8,
  },
  build(input: MnemonicStoryInput): string {
    const { character, radicalIds, classification, phoneticComponent, pinyin, meaning } = input;
    const radicalList =
      radicalIds.length > 0
        ? radicalIds.map((id) => `  - ${id}`).join("\n")
        : "  (no radical decomposition data available)";

    let classificationSection = "";
    if (classification === "phono_semantic" && phoneticComponent) {
      classificationSection =
        `\nCharacter classification: phono-semantic\n` +
        `The phonetic component is ${phoneticComponent.glyph} (${phoneticComponent.pinyin}, meaning: ${phoneticComponent.meaning}).\n` +
        `The story should connect both the meaning clue and the sound clue.`;
    } else if (classification === "compound_ideograph") {
      classificationSection =
        `\nCharacter classification: compound ideograph\n` +
        `The story should explain how the components combine to create the meaning.`;
    } else if (classification === "ideograph") {
      classificationSection =
        `\nCharacter classification: simple ideograph\n` +
        `The story should focus on the abstract meaning directly.`;
    }

    return `You are a Mandarin Chinese teacher creating memorable mnemonic stories to help students remember how Chinese characters are formed.

Character: ${character}${pinyin ? ` (${pinyin})` : ""}${meaning ? ` — ${meaning}` : ""}
Radical decomposition:
${radicalList}${classificationSection}

Create a short, memorable mnemonic story (2-4 sentences) connecting these radicals or components to help a beginner student remember "${character}".

The story should be:
- Engaging and easy to visualize
- 2-4 sentences long
- Written in English
- Focused on how the parts combine to form the meaning of "${character}"

Example: For "休" (rest) — a person (亻) leans against a tree (木) to rest. So "rest" looks like a person resting by a tree.

Respond ONLY with a valid JSON object in this exact format:
{
  "text": "The mnemonic story here."
}

Do not include any text before or after the JSON object.`;
  },
});
