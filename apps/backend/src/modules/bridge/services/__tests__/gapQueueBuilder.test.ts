/**
 * @file apps/backend/src/modules/bridge/services/__tests__/gapQueueBuilder.test.ts
 * @description Epic 41 / Story 41-3: gap queue builder.
 *   - four-tier order (tier 1 recognition .. tier 4 unseen HSK);
 *   - Tier 2 only for `isHskHandwritingSubset`, never non-subset items (PS-04);
 *   - Tier 2 locked until the `digital_recognition` studyCount > 0 unlock;
 *   - Tier 3 only from grammar examples whose entities are mastered `audio_spoken` (PS-06);
 *   - AC3: a zero-recognition profile has no Tier 2 item with unlock_status active;
 *   - AC4: the day-one queue holds at most 10 items; invalid caps fail fast.
 */
import { describe, it, expect } from "vitest";
import {
  BRIDGE_DAILY_CAP,
  buildGapQueue,
  type GapCatalog,
  type GapQueueEntry,
} from "../gapQueueBuilder.js";
import type { CarryoverRow } from "../carryoverCalculator.js";

function row(
  itemType: string,
  itemId: string,
  skillDimension: string,
  studyCount: number,
  mastered = false,
): CarryoverRow {
  return {
    itemType,
    itemId,
    skillDimension,
    studyCount,
    stabilityDays: mastered ? 21 : 0,
    productionSuccessCount: mastered ? 3 : 0,
    productionSessionCount: mastered ? 2 : 0,
  };
}

function masteredAudio(itemType: string, itemId: string): CarryoverRow {
  return row(itemType, itemId, "audio_spoken", 4, true);
}

function characters(count: number, subsetEvery = 0): GapCatalog["hsk12Characters"] {
  return Array.from({ length: count }, (_, index) => ({
    itemId: `ch_${String(index + 1).padStart(4, "0")}`,
    isHskHandwritingSubset: subsetEvery > 0 && (index + 1) % subsetEvery === 0,
  }));
}

const EMPTY_CATALOG: GapCatalog = {
  hsk12Characters: [],
  hsk12Words: [],
  grammarPatterns: [],
};

function tiersOf(queue: readonly GapQueueEntry[]): string[] {
  return queue.map((entry) => entry.tier);
}

describe("buildGapQueue (Story 41-3)", () => {
  it("returns an empty queue for an empty catalog", () => {
    expect(buildGapQueue({ rows: [], catalog: EMPTY_CATALOG })).toEqual([]);
  });

  it("orders the four tiers: recognition, handwriting, grammar, unseen HSK", () => {
    const catalog: GapCatalog = {
      hsk12Characters: [{ itemId: "ch_0001", isHskHandwritingSubset: true }],
      hsk12Words: [{ itemId: "w_0001" }],
      grammarPatterns: [
        {
          contentId: "gr_0001",
          examples: [{ segments: [{ entityType: "word", entityId: "w_9001" }] }],
        },
      ],
    };
    const rows = [masteredAudio("word", "w_9001")];

    const queue = buildGapQueue({ rows, catalog, cap: 100 });

    expect(tiersOf(queue)).toEqual([
      "tier_1_recognition",
      "tier_2_handwriting",
      "tier_3_grammar",
      "tier_4_unseen_hsk",
    ]);
  });

  it("includes only handwriting-subset characters in Tier 2 (PS-04)", () => {
    const catalog: GapCatalog = {
      hsk12Characters: [
        { itemId: "ch_0001", isHskHandwritingSubset: false },
        { itemId: "ch_0002", isHskHandwritingSubset: true },
      ],
      hsk12Words: [],
      grammarPatterns: [],
    };

    const tier2 = buildGapQueue({ rows: [], catalog, cap: 100 }).filter(
      (entry) => entry.tier === "tier_2_handwriting",
    );

    expect(tier2.map((entry) => entry.languageItemId)).toEqual(["ch_0002"]);
  });

  it("locks Tier 2 until digital_recognition studyCount > 0 (AC3)", () => {
    const catalog: GapCatalog = {
      hsk12Characters: characters(3).map((character) => ({
        ...character,
        isHskHandwritingSubset: true,
      })),
      hsk12Words: [],
      grammarPatterns: [],
    };

    const zeroRecognition = buildGapQueue({ rows: [], catalog, cap: 100 });
    const tier2Zero = zeroRecognition.filter((entry) => entry.tier === "tier_2_handwriting");
    expect(tier2Zero.length).toBe(3);
    expect(tier2Zero.every((entry) => entry.unlockStatus === "locked_pending_recognition")).toBe(
      true,
    );

    const rows = [row("character", "ch_0002", "digital_recognition", 1)];
    const unlocked = buildGapQueue({ rows, catalog, cap: 100 }).filter(
      (entry) => entry.tier === "tier_2_handwriting",
    );
    expect(unlocked.find((entry) => entry.languageItemId === "ch_0002")?.unlockStatus).toBe(
      "active",
    );
    expect(unlocked.find((entry) => entry.languageItemId === "ch_0001")?.unlockStatus).toBe(
      "locked_pending_recognition",
    );
  });

  it("AC3: a zero-recognition profile has no Tier 2 item with unlock_status active", () => {
    const catalog: GapCatalog = {
      hsk12Characters: characters(400, 4),
      hsk12Words: [],
      grammarPatterns: [],
    };

    const queue = buildGapQueue({ rows: [], catalog, cap: 1000 });
    const activeTier2 = queue.filter(
      (entry) => entry.tier === "tier_2_handwriting" && entry.unlockStatus === "active",
    );

    expect(activeTier2).toEqual([]);
    expect(queue.some((entry) => entry.tier === "tier_2_handwriting")).toBe(true);
  });

  it("drops a handwriting-studied character from Tier 2", () => {
    const catalog: GapCatalog = {
      hsk12Characters: [{ itemId: "ch_0001", isHskHandwritingSubset: true }],
      hsk12Words: [],
      grammarPatterns: [],
    };
    const rows = [row("character", "ch_0001", "handwriting", 2)];

    const tier2 = buildGapQueue({ rows, catalog, cap: 100 }).filter(
      (entry) => entry.tier === "tier_2_handwriting",
    );

    expect(tier2).toEqual([]);
  });

  it("includes Tier 3 patterns only when every entity in an example is mastered audio (PS-06)", () => {
    const catalog: GapCatalog = {
      hsk12Characters: [],
      hsk12Words: [],
      grammarPatterns: [
        {
          contentId: "gr_mastered",
          examples: [
            {
              segments: [
                { entityType: "character", entityId: "ch_1" },
                { entityType: "word", entityId: "w_1" },
                { entityType: null, entityId: null },
              ],
            },
          ],
        },
        {
          contentId: "gr_unmastered",
          examples: [
            {
              segments: [
                { entityType: "character", entityId: "ch_1" },
                { entityType: "word", entityId: "w_2" },
              ],
            },
          ],
        },
        {
          contentId: "gr_recognition_only",
          examples: [{ segments: [{ entityType: "character", entityId: "ch_2" }] }],
        },
      ],
    };
    const rows = [
      masteredAudio("character", "ch_1"),
      masteredAudio("word", "w_1"),
      row("character", "ch_2", "digital_recognition", 3),
    ];

    const tier3 = buildGapQueue({ rows, catalog, cap: 100 }).filter(
      (entry) => entry.tier === "tier_3_grammar",
    );

    expect(tier3).toEqual([
      {
        tier: "tier_3_grammar",
        languageItemType: null,
        languageItemId: null,
        grammarPatternId: "gr_mastered",
        unlockStatus: "active",
        scheduledDayOffset: 0,
      },
    ]);
  });

  it("does not count a non-mastered audio row as Tier 3 evidence", () => {
    const catalog: GapCatalog = {
      hsk12Characters: [],
      hsk12Words: [],
      grammarPatterns: [
        {
          contentId: "gr_0001",
          examples: [{ segments: [{ entityType: "word", entityId: "w_1" }] }],
        },
      ],
    };
    const rows = [row("word", "w_1", "audio_spoken", 1, false)];

    expect(buildGapQueue({ rows, catalog, cap: 100 })).toEqual([]);
  });

  it("AC4: the day-one queue contains at most 10 items by default", () => {
    const catalog: GapCatalog = {
      hsk12Characters: characters(300, 2),
      hsk12Words: Array.from({ length: 50 }, (_, index) => ({
        itemId: `w_${index + 1}`,
      })),
      grammarPatterns: [],
    };

    const queue = buildGapQueue({ rows: [], catalog });

    expect(BRIDGE_DAILY_CAP).toBe(10);
    expect(queue.length).toBe(10);
    expect(queue.length).toBeLessThanOrEqual(BRIDGE_DAILY_CAP);
  });

  it("AC4: a caller cap is honoured and invalid caps fail fast", () => {
    const catalog: GapCatalog = {
      hsk12Characters: characters(20),
      hsk12Words: [],
      grammarPatterns: [],
    };

    expect(buildGapQueue({ rows: [], catalog, cap: 3 }).length).toBe(3);
    expect(() => buildGapQueue({ rows: [], catalog, cap: 0 })).toThrow(
      "Failed to build gap queue: cap must be a positive integer",
    );
    expect(() => buildGapQueue({ rows: [], catalog, cap: 2.5 })).toThrow(
      "Failed to build gap queue: cap must be a positive integer",
    );
  });

  it("never mutates its inputs", () => {
    const catalog: GapCatalog = {
      hsk12Characters: characters(5, 2),
      hsk12Words: [{ itemId: "w_1" }],
      grammarPatterns: [],
    };
    const rows = [row("character", "ch_0001", "digital_recognition", 1)];
    const before = JSON.stringify({ catalog, rows });

    buildGapQueue({ rows, catalog, cap: 100 });

    expect(JSON.stringify({ catalog, rows })).toBe(before);
  });
});
