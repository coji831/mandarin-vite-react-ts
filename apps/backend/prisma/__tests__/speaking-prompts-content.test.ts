/**
 * @file apps/backend/prisma/__tests__/speaking-prompts-content.test.ts
 * @description Content test for Epic 56 / Story 56-2: every speaking prompt's word ids exist in
 *   `content/seed/phase2/words.json` (the Word dictionary the seed loads) and spell the sentence.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SPEAKING_PHRASE_PROMPTS } from "@mandarin/shared-constants";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const words = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../../../../content/seed/phase2/words.json"), "utf-8"),
) as { id: string; simplified: string }[];
const simplifiedById = new Map(words.map((word) => [word.id, word.simplified]));

describe("speaking phrase prompt words (Story 56-2)", () => {
  it.each(SPEAKING_PHRASE_PROMPTS)("$id words exist and match $hanzi", (prompt) => {
    expect(prompt.wordIds.filter((id) => !simplifiedById.has(id))).toEqual([]);
    expect(prompt.wordIds.map((id) => simplifiedById.get(id)).join("")).toBe(
      prompt.hanzi.replace(/\p{P}/gu, ""),
    );
  });
});
