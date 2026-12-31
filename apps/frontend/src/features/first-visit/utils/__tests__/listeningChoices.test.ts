// @vitest-environment node
/**
 * @file features/first-visit/utils/__tests__/listeningChoices.test.ts
 * @description Unit tests for the pair helpers of the listening practice (Epic 52 / Story 52-3): the correct and swapped
 *   readings, the random order of the two choices, and the characters spoken in order.
 */
import { describe, expect, it } from "vitest";
import type { ToneGateDrill } from "features/tone-gate";
import { buildChoices, drillCharacters, readingOf, swappedReadingOf } from "../listeningChoices";

const drill: ToneGateDrill = {
  id: "gate-01",
  chinese: "妈麻",
  firstPinyin: "mā",
  secondPinyin: "má",
  firstTone: 1,
  secondTone: 2,
  tonePattern: "1+2",
  audioRef: "drills/gate-01.mp3",
};

describe("listeningChoices", () => {
  it("reads the first syllable's pinyin, then the second's", () => {
    expect(readingOf(drill)).toBe("mā má");
  });

  it("swaps the two readings for the wrong choice", () => {
    expect(swappedReadingOf(drill)).toBe("má mā");
  });

  it("speaks the two characters in order", () => {
    expect(drillCharacters(drill)).toEqual(["妈", "麻"]);
  });

  it("keeps the correct reading first when the random draw is below one half", () => {
    const choices = buildChoices(drill, () => 0.2);
    expect(choices.map((choice) => choice.key)).toEqual(["correct", "swapped"]);
    expect(choices.map((choice) => choice.label)).toEqual(["mā má", "má mā"]);
  });

  it("puts the correct reading second when the random draw is one half or more", () => {
    const choices = buildChoices(drill, () => 0.5);
    expect(choices.map((choice) => choice.key)).toEqual(["swapped", "correct"]);
    expect(choices.map((choice) => choice.label)).toEqual(["má mā", "mā má"]);
  });
});
