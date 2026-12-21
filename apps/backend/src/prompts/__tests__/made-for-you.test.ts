/**
 * @file apps/backend/src/prompts/__tests__/made-for-you.test.ts
 * @description Made-for-You prompt v1 (Epic 44 / Story 44-03): the build text carries the target count, the focus and the
 *   allowed studied ids, and the output schema rejects an empty or over-long item list at the gateway boundary.
 */
import { describe, it, expect } from "vitest";
import { resolvePrompt } from "../index.js";
import { madeForYouOutputSchema } from "../made-for-you/v1.js";

describe("made_for_you v1 (Epic 44 / Story 44-03)", () => {
  it("lists the allowed word ids and the requested count", () => {
    const prompt = resolvePrompt("made_for_you", {
      targetCount: 3,
      focus: null,
      allowedWordIds: ["w-hello", "w-love"],
    });

    expect(prompt.id).toBe("made_for_you");
    expect(prompt.version).toBe("v1");
    expect(prompt.task).toBe("made_for_you");
    expect(prompt.text).toContain("Items wanted: 3");
    expect(prompt.text).toContain("w-hello, w-love");
    expect(prompt.text).toContain("Mix vocabulary items and grammar items.");
    expect(prompt.text).toContain("Return exactly 3 items.");
  });

  it("states the grammar focus when the learner picks it", () => {
    const prompt = resolvePrompt("made_for_you", {
      targetCount: 1,
      focus: "grammar",
      allowedWordIds: ["w-hello"],
    });

    expect(prompt.text).toContain("Use grammar items only.");
  });

  it("tells the generator to use grammar only when no vocabulary is studied", () => {
    const prompt = resolvePrompt("made_for_you", {
      targetCount: 1,
      focus: null,
      allowedWordIds: [],
    });

    expect(prompt.text).toContain("use grammar items only.");
    expect(prompt.text).not.toContain("must use a contentId from this list");
  });

  it("accepts a well-formed item list", () => {
    const parsed = madeForYouOutputSchema.safeParse({
      items: [{ kind: "word", contentId: "w-hello", text: "你好" }],
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects an empty item list and an unknown kind", () => {
    expect(madeForYouOutputSchema.safeParse({ items: [] }).success).toBe(false);
    expect(
      madeForYouOutputSchema.safeParse({
        items: [{ kind: "sentence", contentId: "w-hello", text: "你好" }],
      }).success,
    ).toBe(false);
  });

  it("rejects more than ten items", () => {
    const items = Array.from({ length: 11 }, () => ({
      kind: "word" as const,
      contentId: "w-hello",
      text: "你好",
    }));

    expect(madeForYouOutputSchema.safeParse({ items }).success).toBe(false);
  });
});
