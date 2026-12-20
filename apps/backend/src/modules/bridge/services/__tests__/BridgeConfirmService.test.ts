/**
 * @file apps/backend/src/modules/bridge/services/__tests__/BridgeConfirmService.test.ts
 * @description Epic 41 / Story 41-4: the idempotent confirm transaction (AC9, AC10). The repository
 *   and the track service are mocked; the transaction client is a sentinel passed through, so the
 *   tests assert that the track write and the bridge rows share the one transaction.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BRIDGE_TARGET_HSK_LEVEL,
  BridgeConfirmService,
  BridgeNotFastCasualError,
  bridgeTransitionIdFor,
} from "../BridgeConfirmService.js";
import type {
  BridgeRepository,
  StoredBridgeTransition,
} from "../../repositories/BridgeRepository.js";
import type { LearnerTrackService } from "../../../progression/services/LearnerTrackService.js";
import type { GapCatalog } from "../gapQueueBuilder.js";

const TX = { sentinel: "tx" };
const USER = "user-1";
const KEY = "key-abc";
const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const CATALOG: GapCatalog = {
  hsk12Characters: [
    { itemId: "好", isHskHandwritingSubset: true },
    { itemId: "我", isHskHandwritingSubset: false },
  ],
  hsk12Words: [{ itemId: "w_1" }],
  grammarPatterns: [],
};

function storedTransition(transitionId: string, queueItemCount = 4): StoredBridgeTransition {
  return {
    transition: {
      transition_id: transitionId,
      user_id: USER,
      from_track: "fast_casual",
      to_track: "standard_hsk",
      target_hsk_level: BRIDGE_TARGET_HSK_LEVEL,
      carried_audio_count: 3,
      carried_recognition_count: 2,
      daily_bridge_cap: 10,
      triggered_at: new Date("2026-12-20T00:00:00.000Z"),
      confirmed_at: new Date("2026-12-20T00:00:01.000Z"),
    },
    queueItemCount,
  };
}

describe("BridgeConfirmService (Epic 41 / Story 41-4)", () => {
  let repository: {
    listLearnerRows: ReturnType<typeof vi.fn>;
    loadCatalog: ReturnType<typeof vi.fn>;
    findTransition: ReturnType<typeof vi.fn>;
    runInTransaction: ReturnType<typeof vi.fn>;
    readGateTrack: ReturnType<typeof vi.fn>;
    createTransition: ReturnType<typeof vi.fn>;
  };
  let learnerTrackService: { setTrack: ReturnType<typeof vi.fn> };
  let service: BridgeConfirmService;
  const transitionId = bridgeTransitionIdFor(USER, KEY);

  beforeEach(() => {
    repository = {
      listLearnerRows: vi.fn().mockResolvedValue([]),
      loadCatalog: vi.fn().mockResolvedValue(CATALOG),
      findTransition: vi.fn().mockResolvedValue(null),
      runInTransaction: vi.fn(async (work: (tx: unknown) => Promise<unknown>) => work(TX)),
      readGateTrack: vi.fn().mockResolvedValue("fast_casual"),
      createTransition: vi.fn(async (_tx: unknown, write: { queue: unknown[] }) =>
        storedTransition(transitionId, write.queue.length),
      ),
    };
    learnerTrackService = {
      setTrack: vi.fn().mockResolvedValue({
        changed: true,
        track: "standard_hsk",
        previousTrack: "fast_casual",
      }),
    };
    service = new BridgeConfirmService(
      repository as unknown as BridgeRepository,
      learnerTrackService as unknown as LearnerTrackService,
    );
  });

  describe("bridgeTransitionIdFor", () => {
    it("is a deterministic UUID-shaped id per (user, key)", () => {
      expect(bridgeTransitionIdFor(USER, KEY)).toMatch(UUID_SHAPE);
      expect(bridgeTransitionIdFor(USER, KEY)).toBe(transitionId);
    });

    it("differs across keys and across users", () => {
      expect(bridgeTransitionIdFor(USER, "other-key")).not.toBe(transitionId);
      expect(bridgeTransitionIdFor("user-2", KEY)).not.toBe(transitionId);
    });
  });

  it("AC9: a first confirm writes the track, one transition and the queue rows in one transaction", async () => {
    const result = await service.confirm(USER, KEY);

    expect(result.replayed).toBe(false);
    expect(result.transition?.transitionId).toBe(transitionId);
    expect(result.transition?.toTrack).toBe("standard_hsk");
    expect(result.transition?.dailyBridgeCap).toBe(10);
    expect(repository.runInTransaction).toHaveBeenCalledTimes(1);
    expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
      USER,
      "standard_hsk",
      "bridge",
      undefined,
      TX,
    );
    expect(repository.createTransition).toHaveBeenCalledTimes(1);
    const [tx, write] = repository.createTransition.mock.calls[0] as [
      unknown,
      { transitionId: string; queue: Array<{ tier: string; unlockStatus: string }> },
    ];
    expect(tx).toBe(TX);
    expect(write.transitionId).toBe(transitionId);
    // 2 Tier 1 characters, 1 locked Tier 2 character, 1 Tier 4 word (no grammar in the catalog).
    expect(write.queue.map((entry) => entry.tier)).toEqual([
      "tier_1_recognition",
      "tier_1_recognition",
      "tier_2_handwriting",
      "tier_4_unseen_hsk",
    ]);
    expect(write.queue[2].unlockStatus).toBe("locked_pending_recognition");
  });

  it("AC10: a replay with the same key returns the stored transition and writes nothing", async () => {
    repository.findTransition.mockResolvedValue(storedTransition(transitionId));

    const result = await service.confirm(USER, KEY);

    expect(result.replayed).toBe(true);
    expect(result.transition?.transitionId).toBe(transitionId);
    expect(result.transition?.queueItemCount).toBe(4);
    expect(repository.runInTransaction).not.toHaveBeenCalled();
    expect(repository.createTransition).not.toHaveBeenCalled();
    expect(learnerTrackService.setTrack).not.toHaveBeenCalled();
  });

  it("AC10: a concurrent first request that loses the primary-key race re-reads the winner", async () => {
    repository.findTransition
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(storedTransition(transitionId));
    repository.runInTransaction.mockRejectedValueOnce({ code: "P2002" });

    const result = await service.confirm(USER, KEY);

    expect(result.replayed).toBe(true);
    expect(result.transition?.transitionId).toBe(transitionId);
  });

  it("rethrows a non-unique failure from the transaction", async () => {
    repository.runInTransaction.mockRejectedValueOnce(new Error("connection lost"));

    await expect(service.confirm(USER, KEY)).rejects.toThrow("connection lost");
    expect(repository.findTransition).toHaveBeenCalledTimes(1);
  });

  it("rejects a learner who is not on the Fast Casual track and writes nothing", async () => {
    repository.readGateTrack.mockResolvedValue("standard_hsk");

    await expect(service.confirm(USER, KEY)).rejects.toBeInstanceOf(BridgeNotFastCasualError);
    expect(learnerTrackService.setTrack).not.toHaveBeenCalled();
    expect(repository.createTransition).not.toHaveBeenCalled();
  });
});
