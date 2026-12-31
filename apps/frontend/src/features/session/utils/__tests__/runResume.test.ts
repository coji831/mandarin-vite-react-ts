// @vitest-environment node
/**
 * @file features/session/utils/__tests__/runResume.test.ts
 * @description Story 51-9: the position a saved run resumes on, and the parts it still has for Today's resume card.
 */
import { describe, expect, it } from "vitest";
import type { SessionRunSnapshot } from "@mandarin/shared-types";
import { remainingParts, restorePosition } from "../runResume";

const word = (character: string, isNew: boolean) => ({
  id: character,
  itemId: character,
  character,
  pinyin: "",
  meaning: "",
  isNew,
  skillDimension: null,
});

const saved = (step: string, itemIndex = 0, characters = ["喜欢", "朋友"]): SessionRunSnapshot => ({
  itemIndex,
  step,
  updatedAt: "2026-12-28T09:00:00.000Z",
  state: {
    items: characters.map((c, i) => word(c, i === 1)),
    reviewed: 0,
    movedUp: 0,
    storiesRead: 0,
    writeIndex: 0,
    newWordsLeft: 0,
  },
});

describe("restorePosition", () => {
  it("keeps a step that fits the word", () => {
    expect(restorePosition(saved("answer"))?.step).toBe("answer");
    expect(restorePosition(saved("newAnswer", 1))?.step).toBe("newAnswer");
    expect(restorePosition(saved("sentence"))?.step).toBe("sentence");
  });

  it("moves a review step that does not fit to the word's first step", () => {
    expect(restorePosition(saved("newAnswer"))?.step).toBe("front");
    expect(restorePosition(saved("answer", 1))?.step).toBe("newWord");
    expect(restorePosition(saved("bogus"))?.step).toBe("front");
  });

  it("skips a write step that has nothing to write", () => {
    expect(restorePosition(saved("write"))?.step).toBe("sentence");
    expect(restorePosition(saved("writeResult", 0, ["大"]))?.step).toBe("write");
  });

  it("resumes nothing without words or past their end", () => {
    expect(restorePosition({ ...saved("front"), state: null })).toBeNull();
    expect(restorePosition(saved("front", 9))).toBeNull();
  });
});

describe("remainingParts", () => {
  it("names what is left, with writing only when a word is written", () => {
    expect(remainingParts(saved("answer"))).toBe("Review, reading, one sentence");
    expect(remainingParts(saved("front", 0, ["大"]))).toBe(
      "Review, reading, writing, one sentence",
    );
    expect(remainingParts(saved("read"))).toBe("Reading, one sentence");
    expect(remainingParts(saved("sentence"))).toBe("One sentence");
  });
});
