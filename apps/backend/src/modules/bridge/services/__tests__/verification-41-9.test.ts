/**
 * @file apps/backend/src/modules/bridge/services/__tests__/verification-41-9.test.ts
 * @description Epic 41 / Story 41-9: the verification suite for the path-switch bridge.
 *
 *   - AC1: the Month-4 simulation (300 mastered `audio_spoken` HSK 1-2 words, plus partial-mastery
 *     decoys and a small grammar set) switches with zero duplicate lexical rows and 100% of the
 *     `audio_spoken` mastery retained (SRS rows deep-equal before and after the switch).
 *   - AC9: row counts for `BridgeQueueItem` and `PathTransitionEvent` after the switch, and the
 *     replay result.
 *   - AC10: a retried confirm with the same `Idempotency-Key` writes no second transition and no
 *     duplicate queue rows.
 *   - AC8: a locked Tier 2 item returns 409 `BRIDGE_TIER_LOCKED` through the controller, and the
 *     lock clears once its `digital_recognition` row is passing.
 *
 * The repository is an in-memory store with the same method surface as `BridgeRepository`; the
 * services under test are the real ones. Duplicate lexical row means: two queue rows with the same
 * (tier, lexical item) pair, or a queue row for a word the learner already has mastered at
 * `audio_spoken`. Tier 1 and Tier 2 both sequence the same character by design (recognition then
 * handwriting), so those two rows are not duplicates.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConflictException, NotFoundException } from "@nestjs/common";
import type { Request } from "express";
import { getStudiedSet, isMastered } from "@mandarin/shared-constants";
import { BridgeNestController } from "../../nest/bridge-nest.controller.js";
import { BridgeQueueService } from "../BridgeQueueService.js";
import {
  BridgeConfirmService,
  BRIDGE_TARGET_HSK_LEVEL,
  bridgeTransitionIdFor,
} from "../BridgeConfirmService.js";
import { BridgeItemCompleteService, BridgeTierLockedError } from "../BridgeItemCompleteService.js";
import { BridgeCarryoverService } from "../BridgeCarryoverService.js";
import type { BridgeRepository } from "../../repositories/BridgeRepository.js";
import type { CarryoverRow } from "../carryoverCalculator.js";
import type { GapCatalog, GapGrammarPattern } from "../gapQueueBuilder.js";
import type { LearnerTrackService } from "../../../progression/services/LearnerTrackService.js";

const USER = "month4-learner";
const KEY = "month4-switch-key";
const MASTERED_WORDS = 300;
const PARTIAL_WORDS = 5;
const UNSEEN_WORDS = 15;
const CHARACTERS = 150;
const HANDWRITING_SUBSET = 40;

interface QueueRow {
  bridge_item_id: string;
  transition_id: string;
  user_id: string;
  tier: string;
  language_item_id: string | null;
  grammar_pattern_id: string | null;
  unlock_status: string;
  scheduled_day_offset: number;
}

interface TransitionRow {
  transition_id: string;
  user_id: string;
  from_track: string;
  to_track: string;
  target_hsk_level: number;
  carried_audio_count: number;
  carried_recognition_count: number;
  daily_bridge_cap: number;
  triggered_at: Date;
  confirmed_at: Date | null;
}

/** The Month-4 catalog: 150 HSK 1-2 characters (40 handwriting subset), 320 words, 3 grammar patterns. */
function month4Catalog(): GapCatalog {
  const words = MASTERED_WORDS + PARTIAL_WORDS + UNSEEN_WORDS;
  const grammarPatterns: GapGrammarPattern[] = [
    { contentId: "g_1", examples: [{ segments: [{ entityType: "word", entityId: "w_0" }] }] },
    { contentId: "g_2", examples: [{ segments: [{ entityType: "word", entityId: "w_1" }] }] },
    {
      // Ineligible: w_300 is a partial-mastery decoy, not a mastered audio word.
      contentId: "g_3",
      examples: [
        {
          segments: [
            { entityType: "word", entityId: "w_2" },
            { entityType: "word", entityId: "w_300" },
          ],
        },
      ],
    },
  ];
  return {
    hsk12Characters: Array.from({ length: CHARACTERS }, (_, i) => ({
      itemId: `c_${i}`,
      isHskHandwritingSubset: i < HANDWRITING_SUBSET,
    })),
    hsk12Words: Array.from({ length: words }, (_, i) => ({ itemId: `w_${i}` })),
    grammarPatterns,
  };
}

/** The Month-4 learner: 300 mastered audio words, 5 in-progress audio decoys, on Fast Casual. */
function month4Rows(): CarryoverRow[] {
  const mastered: CarryoverRow[] = Array.from({ length: MASTERED_WORDS }, (_, i) => ({
    itemType: "word",
    itemId: `w_${i}`,
    skillDimension: "audio_spoken",
    studyCount: 5,
    stabilityDays: 30,
    productionSuccessCount: 4,
    productionSessionCount: 3,
  }));
  const partial: CarryoverRow[] = Array.from({ length: PARTIAL_WORDS }, (_, i) => ({
    itemType: "word",
    itemId: `w_${MASTERED_WORDS + i}`,
    skillDimension: "audio_spoken",
    studyCount: 2,
    stabilityDays: 10,
    productionSuccessCount: 1,
    productionSessionCount: 1,
  }));
  return [...mastered, ...partial];
}

/** In-memory stand-in for `BridgeRepository`. Writes mirror the Prisma writes the service makes. */
class InMemoryBridgeStore {
  rows: CarryoverRow[] = month4Rows();
  catalog: GapCatalog = month4Catalog();
  gateTrack: string | null = "fast_casual";
  transitions: TransitionRow[] = [];
  queueRows: QueueRow[] = [];

  readonly repository = {
    listLearnerRows: vi.fn(async (userId: string) => {
      expect(userId).toBe(USER);
      return this.rows;
    }),
    loadCatalog: vi.fn(async () => this.catalog),
    findTransition: vi.fn(async (transitionId: string) => {
      const transition = this.transitions.find((t) => t.transition_id === transitionId);
      if (transition === undefined) return null;
      return {
        transition,
        queueItemCount: this.queueRows.filter((q) => q.transition_id === transitionId).length,
      };
    }),
    runInTransaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work(TX)),
    readGateTrack: vi.fn(async () => this.gateTrack),
    createTransition: vi.fn(
      async (
        _tx: unknown,
        write: {
          transitionId: string;
          userId: string;
          fromTrack: string;
          toTrack: string;
          targetHskLevel: number;
          carriedAudioCount: number;
          carriedRecognitionCount: number;
          dailyBridgeCap: number;
          queue: ReadonlyArray<{
            tier: string;
            languageItemId: string | null;
            grammarPatternId: string | null;
            unlockStatus: string;
            scheduledDayOffset: number;
          }>;
        },
        confirmedAt: Date,
      ) => {
        if (this.transitions.some((t) => t.transition_id === write.transitionId)) {
          throw { code: "P2002" };
        }
        const transition: TransitionRow = {
          transition_id: write.transitionId,
          user_id: write.userId,
          from_track: write.fromTrack,
          to_track: write.toTrack,
          target_hsk_level: write.targetHskLevel,
          carried_audio_count: write.carriedAudioCount,
          carried_recognition_count: write.carriedRecognitionCount,
          daily_bridge_cap: write.dailyBridgeCap,
          triggered_at: confirmedAt,
          confirmed_at: confirmedAt,
        };
        this.transitions.push(transition);
        for (const entry of write.queue) {
          this.queueRows.push({
            bridge_item_id: randomUUID(),
            transition_id: write.transitionId,
            user_id: write.userId,
            tier: entry.tier,
            language_item_id: entry.languageItemId,
            grammar_pattern_id: entry.grammarPatternId,
            unlock_status: entry.unlockStatus,
            scheduled_day_offset: entry.scheduledDayOffset,
          });
        }
        return {
          transition,
          queueItemCount: write.queue.length,
        };
      },
    ),
    findBridgeItem: vi.fn(async (userId: string, bridgeItemId: string) => {
      return (
        this.queueRows.find((q) => q.bridge_item_id === bridgeItemId && q.user_id === userId) ??
        null
      );
    }),
    markBridgeItemCompleted: vi.fn(async (userId: string, bridgeItemId: string) => {
      const row = this.queueRows.find(
        (q) => q.bridge_item_id === bridgeItemId && q.user_id === userId,
      );
      if (row === undefined) throw new Error("Failed to complete bridge item: row not owned");
      row.unlock_status = "completed";
      return row;
    }),
  };

  readonly trackService = {
    setTrack: vi.fn(async (_userId: string, track: string) => {
      this.gateTrack = track;
      return { changed: true, track, previousTrack: "fast_casual" };
    }),
  };
}

const TX = { sentinel: "tx" };

/** Capture the rejection of a call, failing the test if it resolves. */
async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Failed to capture error: expected the call to reject");
}

function requestFor(userId: string | undefined): Request {
  return { userId } as unknown as Request;
}

describe("Epic 41 / Story 41-9: bridge verification suite", () => {
  let store: InMemoryBridgeStore;
  let controller: BridgeNestController;
  let confirmService: BridgeConfirmService;
  let completeService: BridgeItemCompleteService;

  beforeEach(() => {
    store = new InMemoryBridgeStore();
    confirmService = new BridgeConfirmService(
      store.repository as unknown as BridgeRepository,
      store.trackService as unknown as LearnerTrackService,
    );
    completeService = new BridgeItemCompleteService(
      store.repository as unknown as BridgeRepository,
    );
    const carryoverService = new BridgeCarryoverService(
      store.repository as unknown as BridgeRepository,
    );
    const queueService = new BridgeQueueService(store.repository as unknown as BridgeRepository);
    controller = new BridgeNestController(
      confirmService,
      completeService,
      carryoverService,
      queueService,
    );
  });

  describe("AC1: Month-4 simulation (300 mastered audio_spoken words)", () => {
    it("fixture holds exactly 300 mastered audio_spoken HSK 1-2 words before the switch", () => {
      const mastered = store.rows.filter((row) => isMastered(row));
      expect(mastered).toHaveLength(MASTERED_WORDS);
      expect(store.gateTrack).toBe("fast_casual");
    });

    it("switches with zero duplicate lexical rows and 100% of audio_spoken retained", async () => {
      const rowsBefore = structuredClone(store.rows);
      const masteredKeysBefore = getStudiedSet(rowsBefore, {
        skillDimension: "audio_spoken",
        masteredOnly: true,
      });
      expect(masteredKeysBefore.size).toBe(MASTERED_WORDS);

      const result = await controller.confirm(KEY, requestFor(USER));
      const transition = result.transition;
      expect(transition).not.toBeNull();
      expect(transition?.carriedAudioCount).toBe(MASTERED_WORDS);
      expect(transition?.toTrack).toBe("standard_hsk");
      expect(transition?.targetHskLevel).toBe(BRIDGE_TARGET_HSK_LEVEL);

      // 100% audio_spoken retained: no SRS row changed, every mastered key is still mastered.
      expect(store.rows).toEqual(rowsBefore);
      const masteredKeysAfter = getStudiedSet(store.rows, {
        skillDimension: "audio_spoken",
        masteredOnly: true,
      });
      expect(masteredKeysAfter).toEqual(masteredKeysBefore);

      // Zero duplicate lexical rows: no (tier, lexical item) pair repeats in the queue...
      const lexicalPairs = store.queueRows.map(
        (q) => `${q.tier}|${q.language_item_id ?? q.grammar_pattern_id ?? ""}`,
      );
      expect(new Set(lexicalPairs).size).toBe(lexicalPairs.length);

      // ...and no queued word is one the learner already has mastered.
      const queuedWords = store.queueRows
        .filter((q) => q.tier === "tier_4_unseen_hsk")
        .map((q) => `word:${q.language_item_id}`);
      for (const key of queuedWords) {
        expect(masteredKeysBefore.has(key)).toBe(false);
      }
    });

    it("sequences the residual of each tier into the queue, with the decoys left out", async () => {
      await controller.confirm(KEY, requestFor(USER));

      const countByTier = (tier: string) => store.queueRows.filter((q) => q.tier === tier).length;
      expect(countByTier("tier_1_recognition")).toBe(CHARACTERS);
      expect(countByTier("tier_2_handwriting")).toBe(HANDWRITING_SUBSET);
      // g_1 and g_2 are eligible; g_3 needs w_300, a partial-mastery decoy, so it is not.
      expect(countByTier("tier_3_grammar")).toBe(2);
      // Words 300-304 are partial-mastery decoys and already studied, so only 305-319 remain.
      expect(countByTier("tier_4_unseen_hsk")).toBe(UNSEEN_WORDS);
      expect(store.queueRows).toHaveLength(CHARACTERS + HANDWRITING_SUBSET + 2 + UNSEEN_WORDS);
    });

    it("meters the queue at the daily cap of 10 per day across the week", async () => {
      await controller.confirm(KEY, requestFor(USER));
      const perDay = new Map<number, number>();
      for (const row of store.queueRows) {
        perDay.set(row.scheduled_day_offset, (perDay.get(row.scheduled_day_offset) ?? 0) + 1);
      }
      expect(Math.max(...perDay.values())).toBeLessThanOrEqual(10);
      expect(Math.min(...perDay.keys())).toBe(0);
      expect(perDay.get(0)).toBe(10);
    });
  });

  describe("AC9: persistence row counts and replay", () => {
    it("writes one PathTransitionEvent and one BridgeQueueItem per queue entry", async () => {
      const result = await controller.confirm(KEY, requestFor(USER));

      expect(store.transitions).toHaveLength(1);
      expect(store.queueRows).toHaveLength(result.transition?.queueItemCount ?? -1);
      expect(
        store.queueRows.every((q) => q.transition_id === store.transitions[0].transition_id),
      ).toBe(true);
      expect(store.trackService.setTrack).toHaveBeenCalledTimes(1);
      expect(store.trackService.setTrack).toHaveBeenCalledWith(
        USER,
        "standard_hsk",
        "bridge",
        undefined,
        TX,
      );
    });

    it("replays with the same key return the existing transition and write no new rows", async () => {
      const first = await controller.confirm(KEY, requestFor(USER));
      const queueCount = store.queueRows.length;

      const replay = await controller.confirm(KEY, requestFor(USER));

      expect(first.replayed).toBe(false);
      expect(replay.replayed).toBe(true);
      expect(replay.transition?.transitionId).toBe(first.transition?.transitionId);
      expect(store.transitions).toHaveLength(1);
      expect(store.queueRows).toHaveLength(queueCount);
      expect(store.trackService.setTrack).toHaveBeenCalledTimes(1);
    });

    it("a different key for an already-switched learner is refused, not re-run", async () => {
      await controller.confirm(KEY, requestFor(USER));
      const error = await captureError(controller.confirm("another-key", requestFor(USER)));

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getResponse()).toEqual({
        code: "BRIDGE_NOT_FAST_CASUAL",
        message: "Failed to confirm bridge transition",
      });
      expect(store.transitions).toHaveLength(1);
    });

    it("the transition id is the deterministic id for (user, key)", async () => {
      const result = await controller.confirm(KEY, requestFor(USER));
      expect(result.transition?.transitionId).toBe(bridgeTransitionIdFor(USER, KEY));
    });
  });

  describe("AC8: recognition-before-handwriting lock (BRIDGE_TIER_LOCKED)", () => {
    it("a locked Tier 2 item returns 409 BRIDGE_TIER_LOCKED through the controller", async () => {
      await controller.confirm(KEY, requestFor(USER));
      const locked = store.queueRows.find(
        (q) => q.tier === "tier_2_handwriting" && q.unlock_status === "locked_pending_recognition",
      );
      expect(locked).toBeDefined();

      const error = await captureError(
        controller.complete(locked?.bridge_item_id ?? "", requestFor(USER)),
      );

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as ConflictException).getStatus()).toBe(409);
      expect((error as ConflictException).getResponse()).toEqual({
        code: "BRIDGE_TIER_LOCKED",
        message: "Failed to complete bridge item",
      });
      expect(locked?.unlock_status).toBe("locked_pending_recognition");
    });

    it("the lock clears once the character's digital_recognition row is passing", async () => {
      await controller.confirm(KEY, requestFor(USER));
      const locked = store.queueRows.find(
        (q) => q.tier === "tier_2_handwriting" && q.unlock_status === "locked_pending_recognition",
      );
      expect(locked).toBeDefined();
      const glyph = locked?.language_item_id ?? "";

      await expect(
        completeService.complete(USER, locked?.bridge_item_id ?? ""),
      ).rejects.toBeInstanceOf(BridgeTierLockedError);

      store.rows.push({
        itemType: "character",
        itemId: glyph,
        skillDimension: "digital_recognition",
        studyCount: 1,
        stabilityDays: 0,
        productionSuccessCount: 0,
        productionSessionCount: 0,
      });

      const completed = await controller.complete(locked?.bridge_item_id ?? "", requestFor(USER));
      expect(completed.item?.unlockStatus).toBe("completed");
    });

    it("an unknown or foreign bridge item id returns 404 NOT_FOUND", async () => {
      await controller.confirm(KEY, requestFor(USER));
      const error = await captureError(
        controller.complete("3f2b8c1e-9d4a-4b7e-8f10-2a6c5d9e7b41", requestFor(USER)),
      );
      expect(error).toBeInstanceOf(NotFoundException);
    });
  });

  describe("carryover read agrees with the switch", () => {
    it("the carryover summary before the switch matches the transition's carried counts", async () => {
      const summary = await controller.carryover(requestFor(USER));
      expect(summary.carryover?.carriedAudioCount).toBe(MASTERED_WORDS);
      expect(summary.carryover?.residualByTier.tier_1_recognition).toBe(CHARACTERS);
      expect(summary.carryover?.residualByTier.tier_2_handwriting).toBe(HANDWRITING_SUBSET);
      expect(summary.carryover?.residualByTier.tier_4_unseen_hsk).toBe(UNSEEN_WORDS);

      const result = await controller.confirm(KEY, requestFor(USER));
      expect(result.transition?.carriedAudioCount).toBe(summary.carryover?.carriedAudioCount);
      expect(result.transition?.carriedRecognitionCount).toBe(
        summary.carryover?.carriedRecognitionCount,
      );
    });
  });
});
