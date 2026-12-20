/**
 * @file apps/backend/src/modules/bridge/services/__tests__/srsCarry.test.ts
 * @description Epic 41 / Story 41-6: SRS carry and maintenance.
 *   - AC5: a switch leaves every existing SRS row's lastReviewed, nextReview and intervalDays equal;
 *   - spoken retention: carried items due now are selected for maintenance, read-only;
 *   - AC11 (PS-02): mastered carried audio is excluded from beginner Pinyin and audio-intro drills,
 *     while word_production stays eligible.
 */
import { describe, it, expect } from "vitest";
import { computeCarryover, type CarryoverRow } from "../carryoverCalculator.js";
import { buildGapQueue, type GapCatalog } from "../gapQueueBuilder.js";
import { scheduleGapQueue } from "../bridgeSchedule.js";
import {
  carriedMasteredAudioKeys,
  filterPs02Drills,
  selectMaintenanceReviews,
  SRS_CARRY_OWNED_FIELDS,
  type BridgeDrillCandidate,
  type MaintenanceRow,
} from "../srsCarry.js";

interface TimedRow extends MaintenanceRow {
  readonly lastReviewed: Date | null;
  readonly nextReview: Date;
  readonly intervalDays: number;
}

const NOW = new Date("2026-12-20T09:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

function mastered(itemType: string, itemId: string): TimedRow {
  return {
    itemType,
    itemId,
    skillDimension: "audio_spoken",
    studyCount: 5,
    stabilityDays: 21,
    productionSuccessCount: 3,
    productionSessionCount: 2,
    lastReviewed: new Date(NOW.getTime() - 3 * DAY),
    nextReview: new Date(NOW.getTime() - DAY),
    intervalDays: 14,
  };
}

function inProgress(itemType: string, itemId: string, nextOffsetDays: number): TimedRow {
  return {
    itemType,
    itemId,
    skillDimension: "audio_spoken",
    studyCount: 2,
    stabilityDays: 0,
    productionSuccessCount: 0,
    productionSessionCount: 0,
    lastReviewed: new Date(NOW.getTime() - 2 * DAY),
    nextReview: new Date(NOW.getTime() + nextOffsetDays * DAY),
    intervalDays: 3,
  };
}

const catalog: GapCatalog = {
  hsk12Characters: [{ itemId: "好", isHskHandwritingSubset: true }],
  hsk12Words: [{ itemId: "你好" }, { itemId: "谢谢" }],
  grammarPatterns: [],
};

describe("SRS carry (AC5)", () => {
  it("leaves lastReviewed, nextReview and intervalDays equal across a switch", () => {
    const rows: TimedRow[] = [
      mastered("character", "好"),
      inProgress("word", "你好", 2),
      inProgress("word", "谢谢", -1),
    ];
    const snapshot = rows.map((r) => ({
      key: `${r.itemType}:${r.itemId}`,
      lastReviewed: r.lastReviewed?.getTime() ?? null,
      nextReview: r.nextReview.getTime(),
      intervalDays: r.intervalDays,
    }));

    const hsk12Keys = new Set(["character:好", "word:你好", "word:谢谢"]);
    computeCarryover({
      rows,
      hsk12Keys,
      universe: {
        tier_1_recognition: new Set(["character:好"]),
        tier_2_handwriting: new Set(["character:好"]),
        tier_3_grammar: new Set(),
        tier_4_unseen_hsk: new Set(["word:你好", "word:谢谢"]),
      },
    });
    const queue = buildGapQueue({ rows, catalog });
    scheduleGapQueue(queue);

    const after = rows.map((r) => ({
      key: `${r.itemType}:${r.itemId}`,
      lastReviewed: r.lastReviewed?.getTime() ?? null,
      nextReview: r.nextReview.getTime(),
      intervalDays: r.intervalDays,
    }));
    expect(after).toEqual(snapshot);
  });

  it("owns no SRS field: the switch may write none", () => {
    expect(SRS_CARRY_OWNED_FIELDS).toEqual([]);
  });
});

describe("spoken retention maintenance", () => {
  it("selects carried items due now, oldest first, without mutating rows", () => {
    const rows: TimedRow[] = [
      mastered("character", "好"),
      inProgress("word", "你好", -1),
      inProgress("word", "谢谢", 5),
      inProgress("word", "other", -2),
    ];
    const carried = new Set(["character:好", "word:你好", "word:谢谢"]);
    const before = rows.map((r) => r.nextReview.getTime());

    const due = selectMaintenanceReviews(rows, carried, NOW, 10);

    expect(due.map((r) => r.itemId)).toEqual(["好", "你好"]);
    expect(rows.map((r) => r.nextReview.getTime())).toEqual(before);
  });

  it("caps the selection and fails fast on an invalid limit", () => {
    const rows = [mastered("character", "好"), inProgress("word", "你好", -1)];
    const carried = new Set(["character:好", "word:你好"]);
    expect(selectMaintenanceReviews(rows, carried, NOW, 1)).toHaveLength(1);
    expect(() => selectMaintenanceReviews(rows, carried, NOW, -1)).toThrow(
      "Failed to select maintenance reviews: limit must be a non-negative integer",
    );
  });
});

describe("PS-02 beginner audio suppression (AC11)", () => {
  const hsk12Keys = new Set(["character:好", "word:你好", "word:谢谢"]);
  const rows: TimedRow[] = [
    mastered("character", "好"),
    inProgress("word", "你好", 2),
    mastered("word", "谢谢"),
  ];

  it("carries only mastered audio items that overlap HSK 1-2", () => {
    const keys = carriedMasteredAudioKeys(rows, hsk12Keys);
    expect([...keys].sort()).toEqual(["character:好", "word:谢谢"]);
  });

  it("drops audio_intro and beginner_pinyin drills for mastered carried items only", () => {
    const keys = carriedMasteredAudioKeys(rows, hsk12Keys);
    const drills: BridgeDrillCandidate[] = [
      { kind: "audio_intro", itemType: "character", itemId: "好" },
      { kind: "beginner_pinyin", itemType: "word", itemId: "谢谢" },
      { kind: "audio_intro", itemType: "word", itemId: "你好" },
      { kind: "word_production", itemType: "character", itemId: "好" },
    ];
    const kept = filterPs02Drills(drills, keys);
    expect(kept).toEqual([
      { kind: "audio_intro", itemType: "word", itemId: "你好" },
      { kind: "word_production", itemType: "character", itemId: "好" },
    ]);
    expect(drills).toHaveLength(4);
  });
});
