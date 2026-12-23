/**
 * @file apps/backend/src/modules/bridge/services/__tests__/carryoverWeight.test.ts
 * @description Epic 48 / Story 48-2 wiring: the admin carryover weight applied to the carried counts.
 *   - weight 1.0 (explicit or by default argument) leaves the unweighted result unchanged;
 *   - a non-default weight multiplies both carried counts, rounds to whole numbers, leaves residuals;
 *   - an invalid weight is refused before any count is computed;
 *   - the read path uses the stored weight, and falls back to the default when no row exists;
 *   - the confirm path writes the weighted counts into the transition.
 *   The repositories are mocked; the weight comes from the real CarryoverWeightService or a stub.
 */
import { describe, it, expect, vi } from "vitest";
import {
  computeCarryover,
  type CarryoverInput,
  type CarryoverRow,
  type CarryoverUniverse,
} from "../carryoverCalculator.js";
import { BridgeCarryoverService } from "../BridgeCarryoverService.js";
import { BridgeConfirmService, bridgeTransitionIdFor } from "../BridgeConfirmService.js";
import type { CarryoverWeightReader } from "../carryoverWeightReader.js";
import type { BridgeRepository } from "../../repositories/BridgeRepository.js";
import type { LearnerTrackService } from "../../../progression/services/LearnerTrackService.js";
import { CarryoverWeightService } from "../../../carryover-weight/services/carryover-weight.service.js";
import type { CarryoverWeightRepository } from "../../../carryover-weight/repositories/carryover-weight.repository.js";
import { CARRYOVER_WEIGHT_DEFAULT } from "../../../carryover-weight/types/carryover-weight.js";
import type { GapCatalog } from "../gapQueueBuilder.js";

const USER = "user-1";
const KEY = "key-weight";

const UNIVERSE: CarryoverUniverse = {
  tier_1_recognition: new Set(["character:好", "character:我", "character:你"]),
  tier_2_handwriting: new Set(["character:好"]),
  tier_3_grammar: new Set(),
  tier_4_unseen_hsk: new Set(["word:你好"]),
};
const HSK12 = new Set(["character:好", "character:我", "word:你好"]);

const CATALOG: GapCatalog = {
  hsk12Characters: [
    { itemId: "好", isHskHandwritingSubset: true },
    { itemId: "我", isHskHandwritingSubset: false },
  ],
  hsk12Words: [{ itemId: "你好" }],
  grammarPatterns: [],
};

function mastered(itemType: string, itemId: string): CarryoverRow {
  return {
    itemType,
    itemId,
    skillDimension: "audio_spoken",
    studyCount: 4,
    stabilityDays: 21,
    productionSuccessCount: 3,
    productionSessionCount: 2,
  };
}

function recognized(itemId: string): CarryoverRow {
  return {
    itemType: "character",
    itemId,
    skillDimension: "digital_recognition",
    studyCount: 1,
    stabilityDays: 0,
    productionSuccessCount: 0,
    productionSessionCount: 0,
  };
}

// Raw carried audio 2 (好 and 你好 are mastered and in HSK 1-2), raw carried recognition 2 (好, 我).
const TWO_AND_TWO: CarryoverInput = {
  rows: [mastered("character", "好"), mastered("word", "你好"), recognized("好"), recognized("我")],
  hsk12Keys: HSK12,
  universe: UNIVERSE,
};

describe("carryover weight in computeCarryover (Epic 48 / Story 48-2)", () => {
  it("weight 1.0 and the default argument give the unweighted result", () => {
    const base = computeCarryover(TWO_AND_TWO);
    expect(base.carriedAudioCount).toBe(2);
    expect(base.carriedRecognitionCount).toBe(2);
    expect(computeCarryover(TWO_AND_TWO, 1.0)).toEqual(base);
    expect(computeCarryover(TWO_AND_TWO, CARRYOVER_WEIGHT_DEFAULT)).toEqual(base);
  });

  it("a non-default weight multiplies both carried counts and leaves the residuals unchanged", () => {
    const base = computeCarryover(TWO_AND_TWO);
    const weighted = computeCarryover(TWO_AND_TWO, 2.5);
    expect(weighted.carriedAudioCount).toBe(5);
    expect(weighted.carriedRecognitionCount).toBe(5);
    expect(weighted.residualByTier).toEqual(base.residualByTier);
  });

  it("rounds a weighted carried count to a whole number, because the stored columns are integers", () => {
    const threeRecognized: CarryoverInput = {
      rows: [recognized("好"), recognized("我"), recognized("你")],
      hsk12Keys: HSK12,
      universe: UNIVERSE,
    };
    expect(computeCarryover(threeRecognized).carriedRecognitionCount).toBe(3);
    expect(computeCarryover(threeRecognized, 0.5).carriedRecognitionCount).toBe(2);
  });

  it("weight 0 zeroes the carried counts and keeps the residuals", () => {
    const base = computeCarryover(TWO_AND_TWO);
    const zero = computeCarryover(TWO_AND_TWO, 0);
    expect(zero.carriedAudioCount).toBe(0);
    expect(zero.carriedRecognitionCount).toBe(0);
    expect(zero.residualByTier).toEqual(base.residualByTier);
  });

  it.each([Number.NaN, -0.5, Number.POSITIVE_INFINITY])(
    "refuses the weight %s before computing any count",
    (value) => {
      expect(() => computeCarryover(TWO_AND_TWO, value)).toThrow(
        "Failed to compute carryover: weight must be a finite number of 0 or more",
      );
    },
  );
});

function makeRepository(rows: CarryoverRow[]) {
  return {
    listLearnerRows: vi.fn().mockResolvedValue(rows),
    loadCatalog: vi.fn().mockResolvedValue(CATALOG),
  };
}

describe("carryover weight on the read path (Epic 48 / Story 48-2)", () => {
  const rows = [recognized("好"), recognized("我")];

  it("applies the stored weight read through CarryoverWeightService", async () => {
    const weightRepository = {
      findRow: vi.fn().mockResolvedValue({
        weight: 2.5,
        updatedByAdminId: null,
        updatedAt: new Date("2026-12-23T00:00:00.000Z"),
      }),
      applyWithAudit: vi.fn(),
    };
    const weightService = new CarryoverWeightService(
      weightRepository as unknown as CarryoverWeightRepository,
    );
    const service = new BridgeCarryoverService(
      makeRepository(rows) as unknown as BridgeRepository,
      weightService,
    );

    const summary = await service.read(USER);

    expect(summary.carriedRecognitionCount).toBe(5);
    expect(summary.carriedAudioCount).toBe(0);
  });

  it("falls back to the default weight when no row is stored, so the counts are unchanged", async () => {
    const weightService = new CarryoverWeightService({
      findRow: vi.fn().mockResolvedValue(null),
      applyWithAudit: vi.fn(),
    } as unknown as CarryoverWeightRepository);
    const service = new BridgeCarryoverService(
      makeRepository(rows) as unknown as BridgeRepository,
      weightService,
    );

    const summary = await service.read(USER);

    expect(await weightService.readWeight()).toBe(CARRYOVER_WEIGHT_DEFAULT);
    expect(summary.carriedRecognitionCount).toBe(2);
  });
});

describe("carryover weight on the confirm path (Epic 48 / Story 48-2)", () => {
  it("writes the weighted carried counts into the transition", async () => {
    const TX = { sentinel: "tx" };
    const repository = {
      listLearnerRows: vi.fn().mockResolvedValue([recognized("好"), recognized("我")]),
      loadCatalog: vi.fn().mockResolvedValue(CATALOG),
      findTransition: vi.fn().mockResolvedValue(null),
      runInTransaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work(TX)),
      readGateTrack: vi.fn().mockResolvedValue("fast_casual"),
      createTransition: vi.fn(
        async (
          _tx: unknown,
          write: {
            transitionId: string;
            targetHskLevel: number;
            carriedAudioCount: number;
            carriedRecognitionCount: number;
            dailyBridgeCap: number;
            queue: unknown[];
          },
        ) => ({
          transition: {
            transition_id: write.transitionId,
            user_id: USER,
            from_track: "fast_casual",
            to_track: "standard_hsk",
            target_hsk_level: write.targetHskLevel,
            carried_audio_count: write.carriedAudioCount,
            carried_recognition_count: write.carriedRecognitionCount,
            daily_bridge_cap: write.dailyBridgeCap,
            triggered_at: new Date("2026-12-23T00:00:00.000Z"),
            confirmed_at: new Date("2026-12-23T00:00:00.000Z"),
          },
          queueItemCount: write.queue.length,
        }),
      ),
    };
    const learnerTrackService = {
      setTrack: vi.fn().mockResolvedValue({
        changed: true,
        track: "standard_hsk",
        previousTrack: "fast_casual",
      }),
    };
    const weightReader: CarryoverWeightReader = { readWeight: async () => 2.5 };
    const service = new BridgeConfirmService(
      repository as unknown as BridgeRepository,
      learnerTrackService as unknown as LearnerTrackService,
      weightReader,
    );

    const result = await service.confirm(USER, KEY);

    expect(repository.createTransition).toHaveBeenCalledTimes(1);
    const write = repository.createTransition.mock.calls[0][1];
    expect(write.transitionId).toBe(bridgeTransitionIdFor(USER, KEY));
    expect(write.carriedRecognitionCount).toBe(5);
    expect(write.carriedAudioCount).toBe(0);
    expect(result.transition?.carriedRecognitionCount).toBe(5);
  });
});
