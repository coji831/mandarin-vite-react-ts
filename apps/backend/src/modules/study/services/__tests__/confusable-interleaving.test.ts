/**
 * @file apps/backend/src/modules/study/services/__tests__/confusable-interleaving.test.ts
 * @description Unit tests for confusable-similar interleaving (Epic 35 / Story
 * 35-7, A28(2)): group interleave, blocked non-confusables, group size 1
 * unaffected, and no interleaving across non-confusable items.
 */
import { describe, it, expect } from "vitest";
import type { StudyCandidate } from "../../types/index.js";
import { interleaveConfusableCandidates } from "../confusable-interleaving.js";

function candidate(itemId: string, interleaveGroup?: string): StudyCandidate {
  return {
    itemType: "word",
    itemId,
    skillDimension: "digital_recognition",
    hskLevel: 1,
    kind: "word_recognition",
    front: itemId,
    back: itemId,
    ...(interleaveGroup !== undefined ? { interleaveGroup } : {}),
  };
}

const ids = (candidates: readonly StudyCandidate[]): string[] =>
  candidates.map((entry) => entry.itemId);

describe("interleaveConfusableCandidates (Story 35-7, A28(2))", () => {
  it("interleaves members of a confusable group so they are not left adjacent", () => {
    const input = [
      candidate("a1", "phonetic:pc_0001"),
      candidate("a2", "phonetic:pc_0001"),
      candidate("blocked1"),
      candidate("blocked2"),
    ];

    const result = interleaveConfusableCandidates(input);

    expect(result).toHaveLength(4);
    const a1Index = result.findIndex((entry) => entry.itemId === "a1");
    const a2Index = result.findIndex((entry) => entry.itemId === "a2");
    expect(Math.abs(a1Index - a2Index)).toBeGreaterThan(1);
    // Members of a group > 1 carry the interleaveGroup key.
    expect(
      result
        .filter((entry) => entry.itemId.startsWith("a"))
        .every((entry) => entry.interleaveGroup === "phonetic:pc_0001"),
    ).toBe(true);
  });

  it("keeps blocked non-confusable items in their original relative order without a group", () => {
    const input = [
      candidate("blocked1"),
      candidate("g1a", "homophone:hao:3"),
      candidate("blocked2"),
      candidate("g1b", "homophone:hao:3"),
      candidate("blocked3"),
    ];

    const result = interleaveConfusableCandidates(input);

    expect(ids(result).filter((id) => id.startsWith("blocked"))).toEqual([
      "blocked1",
      "blocked2",
      "blocked3",
    ]);
    expect(
      result
        .filter((entry) => entry.itemId.startsWith("blocked"))
        .every((entry) => entry.interleaveGroup === undefined),
    ).toBe(true);
  });

  it("leaves a group of size 1 unaffected and clears its group key", () => {
    const input = [
      candidate("x", "phonetic:pc_0002"),
      candidate("y", "homophone:yi:1"),
      candidate("z"),
    ];

    const result = interleaveConfusableCandidates(input);

    expect(ids(result)).toEqual(["x", "y", "z"]);
    expect(result.every((entry) => entry.interleaveGroup === undefined)).toBe(true);
  });

  it("round-robins multiple confusable groups and spreads them through blocked items", () => {
    const input = [
      candidate("p1", "phonetic:pc_0001"),
      candidate("p2", "phonetic:pc_0001"),
      candidate("h1", "homophone:hao:3"),
      candidate("h2", "homophone:hao:3"),
      candidate("blocked"),
    ];

    const result = interleaveConfusableCandidates(input);

    expect(result).toHaveLength(5);
    expect(ids(result).filter((id) => id === "blocked")).toEqual(["blocked"]);
    // Same-group members are not adjacent (round-robin + spread).
    for (const prefix of ["p", "h"]) {
      const indexes = result
        .map((entry, index) => ({ id: entry.itemId, index }))
        .filter((entry) => entry.id.startsWith(prefix))
        .map((entry) => entry.index);
      expect(Math.abs(indexes[0] - indexes[1])).toBeGreaterThan(1);
    }
    expect(
      result
        .filter((entry) => entry.itemId.startsWith("p"))
        .every((entry) => entry.interleaveGroup === "phonetic:pc_0001"),
    ).toBe(true);
    expect(
      result
        .filter((entry) => entry.itemId.startsWith("h"))
        .every((entry) => entry.interleaveGroup === "homophone:hao:3"),
    ).toBe(true);
  });

  it("is a no-op ordering for an all-blocked list and handles an empty list", () => {
    const blocked = [candidate("one"), candidate("two"), candidate("three")];
    expect(ids(interleaveConfusableCandidates(blocked))).toEqual(["one", "two", "three"]);
    expect(interleaveConfusableCandidates([])).toEqual([]);
  });
});
