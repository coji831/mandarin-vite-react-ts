/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/mock-assembly.test.ts
 * @description Story 46-4 AC1 and AC2 (assembly): per `{level, part}` from authored items only,
 *   deterministic for a seed, no part offered without items.
 */
import { describe, it, expect } from "vitest";
import {
  assembleMock,
  countAuthoredItems,
  createRng,
  mockIdFor,
  toMockView,
} from "../mock-assembly.js";
import { MOCK_ITEM_COUNT, OPTION_COUNT, type ExamItemRecord } from "../../types/index.js";

import { levelLabelFor } from "../ExamMockService.js";
import { makePool } from "./test-pool.js";

const POOL = makePool(60);

describe("assembleMock (Story 46-4)", () => {
  it("is deterministic for a seed: same pool and seed give an identical mock", () => {
    const a = assembleMock(POOL, { level: 1, part: "reading", seed: 42 });
    const b = assembleMock([...POOL].reverse(), { level: 1, part: "reading", seed: 42 });
    expect(a).not.toBeNull();
    expect(b).toEqual(a);
  });

  it("changes with the seed", () => {
    const a = assembleMock(POOL, { level: 1, part: "reading", seed: 1 });
    const b = assembleMock(POOL, { level: 1, part: "reading", seed: 2 });
    expect(a?.items.map((i) => i.itemId)).not.toEqual(b?.items.map((i) => i.itemId));
  });

  it("draws every item from the authored pool, with unique items and four unique options", () => {
    const mock = assembleMock(POOL, { level: 1, part: "reading", seed: 7 });
    const ids = new Set(POOL.map((p) => p.id));
    expect(mock?.items).toHaveLength(MOCK_ITEM_COUNT);
    expect(new Set(mock?.items.map((i) => i.itemId)).size).toBe(MOCK_ITEM_COUNT);
    for (const item of mock?.items ?? []) {
      expect(ids.has(item.itemId)).toBe(true);
      expect(item.options).toHaveLength(OPTION_COUNT);
      expect(new Set(item.options.map((o) => o.text)).size).toBe(OPTION_COUNT);
      expect(item.options.some((o) => o.id === item.correctOptionId)).toBe(true);
    }
  });

  it("builds reading items as word -> meaning and listening items as audio -> pinyin", () => {
    const reading = assembleMock(POOL, { level: 2, part: "reading", seed: 3 });
    const listening = assembleMock(POOL, { level: 2, part: "listening", seed: 3 });
    const readItem = reading?.items[0];
    const word = POOL.find((p) => p.id === readItem?.itemId);
    expect(readItem?.prompt).toEqual({ kind: "text", text: word?.simplified });
    const key = readItem?.options.find((o) => o.id === readItem.correctOptionId);
    expect(key?.text).toBe(
      "meaning " +
        word?.id.slice(-5).replace(/^0+/, "") +
        "; second sense " +
        Number(word?.id.slice(-5)),
    );

    const listenItem = listening?.items[0];
    const listenWord = POOL.find((p) => p.id === listenItem?.itemId);
    expect(listenItem?.prompt).toEqual({ kind: "audio", text: listenWord?.simplified });
    const listenKey = listenItem?.options.find((o) => o.id === listenItem.correctOptionId);
    expect(listenKey?.text).toBe(listenWord?.pinyin);
  });

  it("sets the 1200-second mock contract regardless of the item count", () => {
    const mock = assembleMock(POOL, { level: 1, part: "reading", seed: 1, count: 5 });
    expect(mock?.items).toHaveLength(5);
    expect(mock?.timeLimitSeconds).toBe(1200);
    expect(mock?.timeLimitSource).toBe("mock_contract");
  });

  it("never shortens a mock: a pool below the item count returns null", () => {
    expect(assembleMock(makePool(19), { level: 1, part: "reading", seed: 1 })).toBeNull();
    expect(
      assembleMock(makePool(MOCK_ITEM_COUNT), { level: 1, part: "reading", seed: 1 })?.items,
    ).toHaveLength(MOCK_ITEM_COUNT);
  });

  it("offers no part when there are no authored items", () => {
    expect(assembleMock([], { level: 1, part: "listening", seed: 1 })).toBeNull();
    expect(countAuthoredItems([], "reading")).toBe(0);
    expect(countAuthoredItems([], "listening")).toBe(0);
  });

  it("offers no part below the option count and ignores rows without an answer text", () => {
    expect(assembleMock(makePool(3), { level: 1, part: "reading", seed: 1 })).toBeNull();
    const blank: ExamItemRecord[] = makePool(5).map((p) => ({ ...p, pinyin: " " }));
    expect(countAuthoredItems(blank, "listening")).toBe(0);
    expect(countAuthoredItems(blank, "reading")).toBe(5);
  });

  it("collapses rows that share an answer text so options stay unambiguous", () => {
    const dup: ExamItemRecord[] = makePool(8).map((p) => ({ ...p, pinyin: "same" }));
    expect(countAuthoredItems(dup, "listening")).toBe(0);
  });

  it("never exposes the answer key in the learner view", () => {
    const mock = assembleMock(POOL, { level: 1, part: "reading", seed: 9 });
    expect(mock).not.toBeNull();
    if (!mock) return;
    const view = toMockView(mock, levelLabelFor(1, "2025"));
    expect(JSON.stringify(view)).not.toContain("correctOptionId");
    expect(view.mockId).toBe(mockIdFor(1, "reading", 9));
  });
});

describe("createRng", () => {
  it("is a pure function of the seed", () => {
    const a = createRng(5);
    const b = createRng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
