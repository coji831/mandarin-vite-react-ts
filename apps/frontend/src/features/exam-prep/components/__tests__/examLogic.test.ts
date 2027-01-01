/**
 * examLogic.test.ts — Epic 55 / Story 55-13. The results mapping reads a just-scored mock and a stored sitting into one
 * shape; misses group by topic with null as "Unsorted", largest group first.
 */
import { describe, it, expect } from "vitest";
import { SCORE, SITTING } from "../../__fixtures__/examFixtures";
import { missesByTopic, resultsFromScore, resultsFromSitting } from "../examLogic";

describe("resultsFromScore", () => {
  it("takes the wrong and unanswered items as misses, with their topics", () => {
    const results = resultsFromScore(SCORE);
    expect(results.misses).toEqual([
      { itemId: "i-2", topic: null, selectedOptionId: "b", correctOptionId: "a" },
    ]);
    expect(results.missesRecorded).toBe(true);
    expect(results.passed).toBe(false);
  });
});

describe("resultsFromSitting", () => {
  it("reads the stored parts and misses, and the server pass flag", () => {
    const results = resultsFromSitting(SITTING);
    expect(results.correct).toBe(32);
    expect(results.passed).toBe(true);
    expect(results.parts).toEqual([
      { part: "listening", correct: 14, total: 20 },
      { part: "reading", correct: 18, total: 20 },
    ]);
    expect(results.misses).toHaveLength(8);
    expect(results.missesRecorded).toBe(true);
  });

  it("a legacy sitting with a null misses list is not recorded", () => {
    const legacy = {
      ...SITTING,
      complete: false,
      passed: null,
      parts: [{ ...SITTING.parts[0], misses: null }],
    };
    const results = resultsFromSitting(legacy);
    expect(results.missesRecorded).toBe(false);
    expect(results.passed).toBeNull();
  });
});

describe("missesByTopic", () => {
  it("groups by topic, labels null as Unsorted, and sorts the largest group first", () => {
    const groups = missesByTopic(resultsFromSitting(SITTING).misses);
    expect(groups).toEqual([
      { label: "telling the time", count: 6 },
      { label: "measure words", count: 1 },
      { label: "Unsorted", count: 1 },
    ]);
  });

  it("an empty list gives no groups", () => {
    expect(missesByTopic([])).toEqual([]);
  });
});
