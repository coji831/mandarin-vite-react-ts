/**
 * @file apps/backend/src/modules/bridge/services/__tests__/BridgeQueueService.test.ts
 * @description Epic 41 / Story 41-8 prerequisite: the queue read maps `BridgeQueueItem` rows to the
 *   client shape, returns an empty list for a learner with no transition, and never writes.
 */
import { describe, it, expect, vi } from "vitest";
import type { BridgeQueueItem } from "@prisma/client";
import { BridgeQueueService, DEFAULT_DAILY_BRIDGE_CAP } from "../BridgeQueueService.js";
import type { BridgeRepository } from "../../repositories/BridgeRepository.js";

function makeRow(overrides: Partial<BridgeQueueItem>): BridgeQueueItem {
  return {
    bridge_item_id: "3f2b8c1e-9d4a-4b7e-8f10-2a6c5d9e7b41",
    transition_id: "transition-1",
    user_id: "user-1",
    tier: "tier_1_recognition",
    language_item_id: "好",
    grammar_pattern_id: null,
    unlock_status: "active",
    scheduled_day_offset: 0,
    ...overrides,
  };
}

function makeRepository(
  latest: Awaited<ReturnType<BridgeRepository["findLatestTransitionWithItems"]>>,
) {
  const findLatestTransitionWithItems = vi.fn().mockResolvedValue(latest);
  const repository = {
    findLatestTransitionWithItems,
    // Write paths must never be reached by a read.
    runInTransaction: vi.fn(),
    createTransition: vi.fn(),
    markBridgeItemCompleted: vi.fn(),
  };
  return { repository, findLatestTransitionWithItems };
}

describe("BridgeQueueService.read (Epic 41 / Story 41-8 prerequisite)", () => {
  it("returns an empty item list and the default cap for a learner with no transition", async () => {
    const { repository, findLatestTransitionWithItems } = makeRepository(null);
    const service = new BridgeQueueService(repository as unknown as BridgeRepository);

    const result = await service.read("user-empty");

    expect(findLatestTransitionWithItems).toHaveBeenCalledWith("user-empty");
    expect(result).toEqual({ items: [], dailyBridgeCap: DEFAULT_DAILY_BRIDGE_CAP });
    expect(DEFAULT_DAILY_BRIDGE_CAP).toBe(10);
  });

  it("maps each queue row to the client shape and carries the stored daily cap", async () => {
    const { repository } = makeRepository({
      dailyBridgeCap: 10,
      items: [
        makeRow({ bridge_item_id: "a", tier: "tier_1_recognition", scheduled_day_offset: 0 }),
        makeRow({
          bridge_item_id: "b",
          tier: "tier_2_handwriting",
          unlock_status: "locked_pending_recognition",
          language_item_id: "学",
          scheduled_day_offset: 1,
        }),
        makeRow({
          bridge_item_id: "c",
          tier: "tier_3_grammar",
          language_item_id: null,
          grammar_pattern_id: "gp-1",
          unlock_status: "completed",
          scheduled_day_offset: 2,
        }),
      ],
    });
    const service = new BridgeQueueService(repository as unknown as BridgeRepository);

    const result = await service.read("user-1");

    expect(result.dailyBridgeCap).toBe(10);
    expect(result.items).toEqual([
      {
        bridgeItemId: "a",
        tier: "tier_1_recognition",
        unlockStatus: "active",
        languageItemId: "好",
        grammarPatternId: null,
        scheduledDayOffset: 0,
      },
      {
        bridgeItemId: "b",
        tier: "tier_2_handwriting",
        unlockStatus: "locked_pending_recognition",
        languageItemId: "学",
        grammarPatternId: null,
        scheduledDayOffset: 1,
      },
      {
        bridgeItemId: "c",
        tier: "tier_3_grammar",
        unlockStatus: "completed",
        languageItemId: null,
        grammarPatternId: "gp-1",
        scheduledDayOffset: 2,
      },
    ]);
  });

  it("performs no write while reading", async () => {
    const { repository } = makeRepository({ dailyBridgeCap: 10, items: [makeRow({})] });
    const service = new BridgeQueueService(repository as unknown as BridgeRepository);

    await service.read("user-1");

    expect(repository.runInTransaction).not.toHaveBeenCalled();
    expect(repository.createTransition).not.toHaveBeenCalled();
    expect(repository.markBridgeItemCompleted).not.toHaveBeenCalled();
  });
});
