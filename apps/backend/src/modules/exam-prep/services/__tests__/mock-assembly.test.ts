/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/mock-assembly.test.ts
 * @description Story 46-4 AC1 and AC2 (assembly), reworked for epic 55: one whole mock per `{level, seed}`,
 *   20 listening then 20 reading, one 1200-second clock, from authored items only, deterministic for a seed.
 */
import { describe, it, expect } from "vitest";
import {
  assembleMock,
  countAuthoredItems,
  createRng,
  mockIdFor,
  toMockView,
} from "../mock-assembly.js";
import {
  MOCK_ITEMS_PER_PART,
  MOCK_ITEM_COUNT,
  OPTION_COUNT,
  type ExamItemRecord,
} from "../../types/index.js";

import { levelLabelFor } from "../ExamMockService.js";
import { makePool } from "./test-pool.js";

const POOL = makePool(60);

/** The authored word id behind a part-qualified item id (`listening:w_00001` -> `w_00001`). */
function wordIdOf(itemId: string): string {
  return itemId.slice(itemId.indexOf(":") + 1);
}

describe("assembleMock (Story 46-4, epic 55)", () => {
  it("is deterministic for a seed: same pool and seed give an identical mock", () => {
    const a = assembleMock(POOL, { level: 1, seed: 42 });
    const b = assembleMock([...POOL].reverse(), { level: 1, seed: 42 });
    expect(a).not.toBeNull();
    expect(b).toEqual(a);
  });

  it("changes with the seed", () => {
    const a = assembleMock(POOL, { level: 1, seed: 1 });
    const b = assembleMock(POOL, { level: 1, seed: 2 });
    expect(a?.items.map((i) => i.itemId)).not.toEqual(b?.items.map((i) => i.itemId));
  });

  it("assembles 40 items: 20 listening then 20 reading, unique within each part, four options each", () => {
    const mock = assembleMock(POOL, { level: 1, seed: 7 });
    const ids = new Set(POOL.map((p) => p.id));
    expect(mock?.items).toHaveLength(MOCK_ITEM_COUNT);
    const listening = mock?.items.filter((i) => i.part === "listening") ?? [];
    const reading = mock?.items.filter((i) => i.part === "reading") ?? [];
    expect(listening).toHaveLength(MOCK_ITEMS_PER_PART);
    expect(reading).toHaveLength(MOCK_ITEMS_PER_PART);
    expect(mock?.items.slice(0, MOCK_ITEMS_PER_PART).every((i) => i.part === "listening")).toBe(
      true,
    );
    expect(mock?.items.slice(MOCK_ITEMS_PER_PART).every((i) => i.part === "reading")).toBe(true);
    expect(new Set(listening.map((i) => i.itemId)).size).toBe(MOCK_ITEMS_PER_PART);
    expect(new Set(reading.map((i) => i.itemId)).size).toBe(MOCK_ITEMS_PER_PART);
    for (const item of mock?.items ?? []) {
      expect(ids.has(wordIdOf(item.itemId))).toBe(true);
      expect(item.options).toHaveLength(OPTION_COUNT);
      expect(new Set(item.options.map((o) => o.text)).size).toBe(OPTION_COUNT);
      expect(item.options.some((o) => o.id === item.correctOptionId)).toBe(true);
    }
  });

  it("builds reading items as word -> meaning and listening items as audio -> meaning", () => {
    const mock = assembleMock(POOL, { level: 2, seed: 3 });
    const listenItem = mock?.items[0];
    const listenWord = POOL.find((p) => p.id === wordIdOf(listenItem?.itemId ?? ""));
    expect(listenItem?.prompt).toEqual({ kind: "audio", text: listenWord?.simplified });
    const listenKey = listenItem?.options.find((o) => o.id === listenItem.correctOptionId);
    expect(listenKey?.text).toBe(listenWord?.meaning.split("; ").slice(0, 2).join("; "));

    const readItem = mock?.items[MOCK_ITEMS_PER_PART];
    const word = POOL.find((p) => p.id === wordIdOf(readItem?.itemId ?? ""));
    expect(readItem?.prompt).toEqual({ kind: "text", text: word?.simplified });
    const key = readItem?.options.find((o) => o.id === readItem.correctOptionId);
    expect(key?.text).toBe(
      "meaning " +
        word?.id.slice(-5).replace(/^0+/, "") +
        "; second sense " +
        Number(word?.id.slice(-5)),
    );
  });

  it("keeps dictionary notation out of the answers", () => {
    const noted: ExamItemRecord[] = makePool(MOCK_ITEMS_PER_PART).map((p, i) => ({
      ...p,
      meaning: `you ${i} (informal, as opposed to courteous 您[nin2]); thou 汝[ru3]`,
    }));
    const mock = assembleMock(noted, { level: 1, seed: 1 });
    const texts = mock?.items.flatMap((item) => item.options.map((o) => o.text)) ?? [];
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.filter((text) => /[[\]()]/.test(text))).toEqual([]);
    expect(texts[0]).toMatch(/^you \d+; thou 汝$/);
  });

  it("sets one 1200-second mock contract for the whole mock", () => {
    const mock = assembleMock(POOL, { level: 1, seed: 1 });
    expect(mock?.timeLimitSeconds).toBe(1200);
    expect(mock?.timeLimitSource).toBe("mock_contract");
  });

  it("never shortens a mock: a part with fewer than 20 authored items returns null", () => {
    expect(assembleMock(makePool(19), { level: 1, seed: 1 })).toBeNull();
    expect(assembleMock(makePool(MOCK_ITEMS_PER_PART), { level: 1, seed: 1 })?.items).toHaveLength(
      MOCK_ITEM_COUNT,
    );
  });

  it("offers no part when there are no authored items", () => {
    expect(assembleMock([], { level: 1, seed: 1 })).toBeNull();
    expect(countAuthoredItems([], "reading")).toBe(0);
    expect(countAuthoredItems([], "listening")).toBe(0);
  });

  it("offers no part below the option count and ignores rows without an answer text", () => {
    expect(assembleMock(makePool(3), { level: 1, seed: 1 })).toBeNull();
    const blank: ExamItemRecord[] = makePool(5).map((p) => ({ ...p, meaning: " " }));
    expect(countAuthoredItems(blank, "listening")).toBe(0);
    expect(countAuthoredItems(blank, "reading")).toBe(0);
  });

  it("collapses rows that share an answer text so options stay unambiguous", () => {
    const dup: ExamItemRecord[] = makePool(8).map((p) => ({ ...p, meaning: "same" }));
    expect(countAuthoredItems(dup, "listening")).toBe(0);
  });

  it("never exposes the answer key in the learner view", () => {
    const mock = assembleMock(POOL, { level: 1, seed: 9 });
    expect(mock).not.toBeNull();
    if (!mock) return;
    const view = toMockView(mock, levelLabelFor(1, "2025"));
    expect(JSON.stringify(view)).not.toContain("correctOptionId");
    expect(view.mockId).toBe(mockIdFor(1, 9));
    expect(view.items).toHaveLength(MOCK_ITEM_COUNT);
    expect(view.items[0]?.part).toBe("listening");
  });
});

describe("createRng", () => {
  it("is a pure function of the seed", () => {
    const a = createRng(5);
    const b = createRng(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
