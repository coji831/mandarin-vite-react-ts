/**
 * @file features/review/services/__tests__/guestReviewSource.test.ts
 * @description Epic 35 / Story 35-3 (AC3) — the guest source accepts canonical
 * `SRS_ITEM_TYPES` queue values (and legacy aliases), builds `word` items for
 * the pinyin step, and keeps the existing public-content fallback.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fetchGuestReviewItems,
  getGuestCard,
  orderGuestItemsByDue,
  recordGuestRating,
  resetGuestSchedule,
} from "../guestReviewSource";
import { DEFAULT_PARAMS, createCard, next } from "@mandarin/srs-core";
import type { ReviewItem } from "../../types";
import type { PinyinTonesPool } from "features/foundations";
import type { RadicalData } from "features/radicals";

const { mockGetPool, mockGetCharMap, mockLoadAllRadicals } = vi.hoisted(() => ({
  mockGetPool: vi.fn(),
  mockGetCharMap: vi.fn(),
  mockLoadAllRadicals: vi.fn(),
}));

vi.mock("features/foundations", () => ({
  foundationsService: { getPinyinTonesPool: () => mockGetPool() },
}));
vi.mock("shared/services", () => ({
  fetchPinyinCharacterMap: () => mockGetCharMap(),
}));
vi.mock("features/radicals", () => ({
  radicalsService: { loadAllRadicals: () => mockLoadAllRadicals() },
}));

const POOL = {
  initials: [],
  finals: [],
  combinations: [
    { initial: "b", final: "a", tones: ["bā", null, null, null, null] },
    { initial: "h", final: "ao", tones: ["hǎo", null, null, null, null] },
  ],
  toneInfo: [],
  tonePairs: [],
  toneRules: [],
} as unknown as PinyinTonesPool;

const CHAR_MAP = { bā: "八", hǎo: "好" };

function makeRadical(id: string, glyph: string, meaning: string, index: number): RadicalData {
  return {
    id,
    glyph,
    alternate_glyphs: [],
    name_pinyin: `${id}-pinyin`,
    meaning,
    stroke_count: 1,
    is_recommended: false,
    kangxi_index: index,
    metadata: {},
  };
}

const RADICALS = [
  makeRadical("rad_1", "一", "one", 1),
  makeRadical("rad_2", "二", "two", 2),
  makeRadical("rad_3", "三", "three", 3),
  makeRadical("rad_4", "四", "four", 4),
];

beforeEach(() => {
  mockGetPool.mockResolvedValue(POOL);
  mockGetCharMap.mockResolvedValue(CHAR_MAP);
  mockLoadAllRadicals.mockResolvedValue(RADICALS);
});

describe("fetchGuestReviewItems — canonical types (Story 35-3)", () => {
  it("builds pinyin-syllable items for the canonical pinyin queue", async () => {
    const items = await fetchGuestReviewItems("pinyin-syllable");

    expect(items).toHaveLength(2);
    expect(items.every((item) => item.itemType === "pinyin-syllable")).toBe(true);
    expect(mockLoadAllRadicals).not.toHaveBeenCalled();
  });

  it("still resolves the legacy pinyin alias to the same queue", async () => {
    const items = await fetchGuestReviewItems("pinyin");

    expect(items).toHaveLength(2);
    expect(items.every((item) => item.itemType === "pinyin-syllable")).toBe(true);
  });

  it("builds tone-syllable items for the canonical tone queue and its legacy aliases", async () => {
    for (const type of ["tone-syllable", "tone", "tones"]) {
      const items = await fetchGuestReviewItems(type);
      expect(items).toHaveLength(2);
      expect(items.every((item) => item.itemType === "tone-syllable")).toBe(true);
    }
  });

  it("builds radical items for the canonical radical queue", async () => {
    const items = await fetchGuestReviewItems("radical");

    expect(mockLoadAllRadicals).toHaveBeenCalledTimes(1);
    expect(items).toHaveLength(4);
    expect(items.every((item) => item.itemType === "radical")).toBe(true);
  });

  it("keeps the radical fallback for character-radical and its legacy alias", async () => {
    for (const type of ["character-radical", "char-radical"]) {
      const items = await fetchGuestReviewItems(type);
      expect(mockLoadAllRadicals).toHaveBeenCalled();
      expect(items).toHaveLength(4);
      expect(items.every((item) => item.itemType === "radical")).toBe(true);
    }
  });

  it("builds word items for the word queue on the pinyin-step payload", async () => {
    const items = await fetchGuestReviewItems("word");

    expect(items).toHaveLength(2);
    expect(items.every((item) => item.itemType === "word")).toBe(true);
    expect(items.every((item) => item.id.startsWith("guest-word-"))).toBe(true);
    expect(items.every((item) => Boolean(item.character) && Boolean(item.plainPinyin))).toBe(true);
    expect(items.find((item) => item.character === "八")).toMatchObject({
      itemType: "word",
      itemId: "八",
      plainPinyin: "ba",
    });
  });

  it("honours the limit for the word queue", async () => {
    const items = await fetchGuestReviewItems("word", 1);

    expect(items).toHaveLength(1);
    expect(items[0].itemType).toBe("word");
  });

  it("keeps the existing pinyin fallback for an unknown type", async () => {
    const items = await fetchGuestReviewItems("unknown");

    expect(items).toHaveLength(2);
    expect(items.every((item) => item.itemType === "pinyin-syllable")).toBe(true);
  });
});

describe("guest in-session scheduling (Story 45-06)", () => {
  const NOW = new Date("2026-12-21T10:00:00.000Z");
  const ITEM_ID = "guest-pinyin-八";

  beforeEach(() => {
    resetGuestSchedule();
  });

  it("advances the due time of a rated item using srs-core with DEFAULT_PARAMS", () => {
    const expected = next(createCard(NOW), NOW, "good", DEFAULT_PARAMS).card;

    const card = recordGuestRating(ITEM_ID, "good", NOW);

    expect(card.due.getTime()).toBeGreaterThan(NOW.getTime());
    expect(card.due.getTime()).toBe(expected.due.getTime());
    expect(card.stability).toBe(expected.stability);
    expect(getGuestCard(ITEM_ID)).toBe(card);
  });

  it("schedules a repeat rating from the stored in-session card, not from scratch", () => {
    const first = recordGuestRating(ITEM_ID, "good", NOW);
    const later = new Date(first.due.getTime());
    const second = recordGuestRating(ITEM_ID, "good", later);

    expect(second.reps).toBe(first.reps + 1);
    expect(second.due.getTime()).toBeGreaterThan(later.getTime());
  });

  it("accepts again and easy as well as good", () => {
    expect(recordGuestRating("guest-a", "again", NOW).reps).toBe(1);
    expect(recordGuestRating("guest-b", "easy", NOW).reps).toBe(1);
  });

  it("writes nothing to localStorage or sessionStorage and makes no request", () => {
    const localSet = vi.spyOn(Storage.prototype, "setItem");
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    recordGuestRating(ITEM_ID, "good", NOW);
    recordGuestRating(ITEM_ID, "again", NOW);

    expect(localSet).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    localSet.mockRestore();
    fetchSpy.mockRestore();
  });

  it("orders unrated items first, then rated items by ascending due time", () => {
    const a = { id: "guest-a" } as ReviewItem;
    const b = { id: "guest-b" } as ReviewItem;
    const c = { id: "guest-c" } as ReviewItem;
    recordGuestRating("guest-a", "good", NOW);
    recordGuestRating("guest-b", "again", NOW);

    const ordered = orderGuestItemsByDue([a, b, c]);

    expect(ordered.map((item) => item.id)).toEqual(["guest-c", "guest-b", "guest-a"]);
  });

  it("clears the in-session schedule on reset", () => {
    recordGuestRating(ITEM_ID, "good", NOW);

    resetGuestSchedule();

    expect(getGuestCard(ITEM_ID)).toBeUndefined();
  });
});
