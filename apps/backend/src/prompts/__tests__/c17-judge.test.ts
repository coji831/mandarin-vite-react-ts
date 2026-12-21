/**
 * @file apps/backend/src/prompts/__tests__/c17-judge.test.ts
 * @description C17 judge prompt v1 tests (Epic 44 / Story 44-06): registration, the build text, and the verdict schema.
 */
import { describe, it, expect } from "vitest";
import { resolvePrompt } from "../index.js";
import { c17JudgeOutputSchema } from "../c17-judge/v1.js";

describe("c17_judge v1 (Epic 44 / Story 44-06)", () => {
  const prompt = resolvePrompt("c17_judge", {
    items: [
      { kind: "word", text: "你好" },
      { kind: "grammar", text: "我爱你" },
    ],
  });

  it("resolves with the id, task and schema name", () => {
    expect(prompt.id).toBe("c17_judge");
    expect(prompt.task).toBe("c17_judge");
    expect(prompt.version).toBe("v1");
    expect(prompt.schemaName).toBe("c17_judge.v1");
  });

  it("lists each item in order with its kind and asks one acceptance question", () => {
    expect(prompt.text).toContain("1. (word) 你好");
    expect(prompt.text).toContain("2. (grammar) 我爱你");
    expect(prompt.text).toContain('"acceptable" only when every item passes');
  });

  it("accepts a verdict of acceptable or unacceptable and rejects any other value", () => {
    expect(c17JudgeOutputSchema.safeParse({ verdict: "acceptable" }).success).toBe(true);
    expect(c17JudgeOutputSchema.safeParse({ verdict: "unacceptable" }).success).toBe(true);
    expect(c17JudgeOutputSchema.safeParse({ verdict: "pass" }).success).toBe(false);
    expect(c17JudgeOutputSchema.safeParse({}).success).toBe(false);
  });
});
