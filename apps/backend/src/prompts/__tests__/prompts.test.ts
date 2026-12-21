/**
 * @file apps/backend/src/prompts/__tests__/prompts.test.ts
 * @description Unit tests for the prompt registry + three v1 prompts (Epic 34
 *   / Story 34-4): registry resolution, schema valid/invalid, build output
 *   (including the former inline prompt content) and fallback text.
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../../shared/utils/logger", () => ({
  createLogger: vi.fn(() => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  })),
}));

import { resolvePrompt, PROMPTS } from "../index.js";
import { DEFAULT_FALLBACK } from "../../shared/constants/ai.js";

describe("prompt registry (Story 34-4)", () => {
  it("registers the v1 prompts", () => {
    expect(Object.keys(PROMPTS).sort()).toEqual([
      "c17_judge",
      "daily_plan_summary",
      "exam_prep_summary",
      "explain",
      "made_for_you",
      "mnemonic_story",
      "passage_generation",
      "quiz_feedback",
    ]);
    for (const def of Object.values(PROMPTS)) {
      expect(def.version).toBe("v1");
      expect(typeof def.schemaName).toBe("string");
      expect(typeof def.build).toBe("function");
    }
  });

  it("rejects an unknown prompt key", () => {
    expect(() => resolvePrompt("nope" as never, {} as never)).toThrow(/Failed to resolve prompt/);
  });
});

describe("explain v1 (Epic 42 / Story 42-5, L2-only)", () => {
  const prompt = resolvePrompt("explain", {
    subjectText: "爱 (ài) — to love",
    referenceExplanation: null,
    level: 1,
  });

  it("states the item's HSK level and keeps vocabulary within HSK 1-2", () => {
    expect(prompt.text).toContain("HSK level: 1");
    expect(prompt.text).toContain("Scale the explanation to HSK level 1");
    expect(prompt.text).toContain("keep every word you use inside HSK 1–2 vocabulary");
  });

  it("passes a level-2 item's level into the prompt", () => {
    const level2 = resolvePrompt("explain", {
      subjectText: "爱 (ài) — to love",
      referenceExplanation: null,
      level: 2,
    });
    expect(level2.text).toContain("HSK level: 2");
    expect(level2.text).toContain("Scale the explanation to HSK level 2");
    expect(level2.text).not.toContain("HSK level: 1");
  });

  it("asks for the explanation in Simplified Chinese only (target language)", () => {
    expect(prompt.text).toContain("Write the explanation in Simplified Chinese only");
  });

  it("forbids a first-language translation or English gloss in the body", () => {
    expect(prompt.text).toContain("Do not translate the item or its meaning into English");
    expect(prompt.text).toContain("do not add an English gloss");
  });

  it("keeps the JSON body envelope the gateway expects", () => {
    expect(prompt.text).toContain('"body"');
    expect(prompt.schema.safeParse({ body: "爱是一种感情。" }).success).toBe(true);
    expect(prompt.schema.safeParse({ text: "x" }).success).toBe(false);
  });
});

describe("mnemonic_story v1 (Story 34-4)", () => {
  const prompt = resolvePrompt("mnemonic_story", {
    character: "沐",
    radicalIds: ["r_water", "r_wood"],
    classification: "phono_semantic",
    phoneticComponent: { glyph: "木", pinyin: "mu", meaning: "wood" },
    pinyin: "mu4",
    meaning: "to bathe",
  });

  it("resolves identity, defaults and fallback text", () => {
    expect(prompt.id).toBe("mnemonic_story");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("mnemonic_story");
    expect(prompt.schemaName).toBe("mnemonic_story.v1");
    expect(prompt.defaults).toEqual({ maxTokens: 300, temperature: 0.8 });
    expect(prompt.fallbackText).toBe(DEFAULT_FALLBACK);
  });

  it("builds the prompt with context and the JSON response instruction", () => {
    expect(prompt.text).toContain("Character: 沐 (mu4) — to bathe");
    expect(prompt.text).toContain("  - r_water");
    expect(prompt.text).toContain("phono-semantic");
    expect(prompt.text).toContain("木 (mu, meaning: wood)");
    expect(prompt.text).toContain("connect both the meaning clue and the sound clue");
    expect(prompt.text).toContain('"text"');
    expect(prompt.text).toContain("Respond ONLY with a valid JSON object");
  });

  it("handles missing radicals / classification", () => {
    const plain = resolvePrompt("mnemonic_story", { character: "好", radicalIds: [] });
    expect(plain.text).toContain("(no radical decomposition data available)");
    expect(plain.text).not.toContain("Character classification:");
  });

  it("validates the { text } output schema", () => {
    expect(prompt.schema.safeParse({ text: "A story" }).success).toBe(true);
    expect(prompt.schema.safeParse({ text: 5 }).success).toBe(false);
    expect(prompt.schema.safeParse({}).success).toBe(false);
    expect(prompt.schema.safeParse(null).success).toBe(false);
  });
});

describe("quiz_feedback v1 (Story 34-4)", () => {
  const prompt = resolvePrompt("quiz_feedback", {
    wordId: "w1",
    userAnswer: "ma",
    correctAnswer: "mǎ",
    questionType: "audio-to-pinyin-tone",
  });

  it("resolves identity, timeout default and fallback text", () => {
    expect(prompt.id).toBe("quiz_feedback");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("quiz_feedback");
    expect(prompt.defaults).toEqual({ timeoutMs: 5000 });
    expect(prompt.fallbackText).toBe(DEFAULT_FALLBACK);
  });

  it("builds the tutor prompt with the student/correct answers + JSON instruction", () => {
    expect(prompt.text).toContain("Mandarin Chinese tutor");
    expect(prompt.text).toContain('Student answered: "ma"');
    expect(prompt.text).toContain('Correct answer: "mǎ"');
    expect(prompt.text).toContain("Question type: audio-to-pinyin-tone");
    expect(prompt.text).toContain('"text"');
  });

  it("validates the { text } output schema", () => {
    expect(prompt.schema.safeParse({ text: "Explanation" }).success).toBe(true);
    expect(prompt.schema.safeParse({ text: 1 }).success).toBe(false);
    expect(prompt.schema.safeParse([]).success).toBe(false);
  });
});

describe("passage_generation v1 (Story 34-4)", () => {
  const prompt = resolvePrompt("passage_generation", { topic: "我的爱好", hskLevel: 2 });

  it("resolves identity, defaults and no fallback text", () => {
    expect(prompt.id).toBe("passage_generation");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("passage_generation");
    expect(prompt.defaults).toEqual({ maxTokens: 1024, timeoutMs: 30000 });
    expect(prompt.fallbackText).toBeUndefined();
  });

  it("builds the graded-passage prompt with the HSK word-count table", () => {
    expect(prompt.text).toContain("Topic: 我的爱好");
    expect(prompt.text).toContain("Target HSK Level: 2");
    expect(prompt.text).toContain("approximately 50 words");
    expect(prompt.text).toContain("HSK 3");
    expect(prompt.text).toContain('"sentences"');
  });

  it("validates the sentences schema", () => {
    expect(
      prompt.schema.safeParse({
        sentences: [
          { index: 0, text: "我喜欢学习中文。" },
          { index: 1, text: "今天天气很好。" },
        ],
      }).success,
    ).toBe(true);
    expect(prompt.schema.safeParse({ sentences: [{ index: -1, text: "x" }] }).success).toBe(false);
    expect(prompt.schema.safeParse({ sentences: [{ index: 0, text: "" }] }).success).toBe(false);
    expect(prompt.schema.safeParse({ sentences: [{ index: 0.5, text: "x" }] }).success).toBe(false);
    expect(prompt.schema.safeParse({}).success).toBe(false);
    expect(prompt.schema.safeParse({ sentences: "nope" }).success).toBe(false);
  });
});
