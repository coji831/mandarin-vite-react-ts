/**
 * @file apps/backend/src/modules/bridge/services/__tests__/BridgeItemCompleteService.test.ts
 * @description Epic 41 / Story 41-5: the complete service and the Tier 2 recognition lock. The
 *   repository is mocked; the lock reads the shared `getStudiedSet` over `digital_recognition`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BridgeItemCompleteService,
  BridgeItemNotFoundError,
  BridgeTierLockedError,
} from "../BridgeItemCompleteService.js";
import type { BridgeRepository } from "../../repositories/BridgeRepository.js";

const USER = "user-1";
const ITEM_ID = "3f2b8c1e-9d4a-4b7e-8f10-2a6c5d9e7b41";

function queueRow(overrides: Record<string, unknown> = {}) {
  return {
    bridge_item_id: ITEM_ID,
    transition_id: "t-1",
    user_id: USER,
    tier: "tier_2_handwriting",
    language_item_id: "好",
    grammar_pattern_id: null,
    unlock_status: "locked_pending_recognition",
    scheduled_day_offset: 0,
    ...overrides,
  };
}

describe("BridgeItemCompleteService (Epic 41 / Story 41-5)", () => {
  let repository: {
    findBridgeItem: ReturnType<typeof vi.fn>;
    listLearnerRows: ReturnType<typeof vi.fn>;
    markBridgeItemCompleted: ReturnType<typeof vi.fn>;
  };
  let service: BridgeItemCompleteService;

  beforeEach(() => {
    repository = {
      findBridgeItem: vi.fn(),
      listLearnerRows: vi.fn().mockResolvedValue([]),
      markBridgeItemCompleted: vi.fn(async () => queueRow({ unlock_status: "completed" })),
    };
    service = new BridgeItemCompleteService(repository as unknown as BridgeRepository);
  });

  it("throws BridgeItemNotFoundError for an item the learner does not own, writing nothing", async () => {
    repository.findBridgeItem.mockResolvedValue(null);

    await expect(service.complete(USER, ITEM_ID)).rejects.toBeInstanceOf(BridgeItemNotFoundError);
    expect(repository.findBridgeItem).toHaveBeenCalledWith(USER, ITEM_ID);
    expect(repository.markBridgeItemCompleted).not.toHaveBeenCalled();
  });

  it("completes an active Tier 1 item without reading recognition rows", async () => {
    repository.findBridgeItem.mockResolvedValue(
      queueRow({ tier: "tier_1_recognition", unlock_status: "active" }),
    );

    const item = await service.complete(USER, ITEM_ID);

    expect(repository.listLearnerRows).not.toHaveBeenCalled();
    expect(repository.markBridgeItemCompleted).toHaveBeenCalledWith(USER, ITEM_ID);
    expect(item.unlockStatus).toBe("completed");
  });

  it("refuses a locked Tier 2 item with no passing digital_recognition row (AC8)", async () => {
    repository.findBridgeItem.mockResolvedValue(queueRow());
    repository.listLearnerRows.mockResolvedValue([
      {
        itemType: "character",
        itemId: "好",
        skillDimension: "digital_recognition",
        studyCount: 0,
      },
    ]);

    await expect(service.complete(USER, ITEM_ID)).rejects.toBeInstanceOf(BridgeTierLockedError);
    expect(repository.markBridgeItemCompleted).not.toHaveBeenCalled();
  });

  it("refuses a locked Tier 2 item when the passing recognition is for a different character", async () => {
    repository.findBridgeItem.mockResolvedValue(queueRow());
    repository.listLearnerRows.mockResolvedValue([
      {
        itemType: "character",
        itemId: "们",
        skillDimension: "digital_recognition",
        studyCount: 3,
      },
    ]);

    await expect(service.complete(USER, ITEM_ID)).rejects.toBeInstanceOf(BridgeTierLockedError);
  });

  it("refuses a locked Tier 2 item when only a non-recognition dimension is studied", async () => {
    repository.findBridgeItem.mockResolvedValue(queueRow());
    repository.listLearnerRows.mockResolvedValue([
      { itemType: "character", itemId: "好", skillDimension: "handwriting", studyCount: 5 },
    ]);

    await expect(service.complete(USER, ITEM_ID)).rejects.toBeInstanceOf(BridgeTierLockedError);
  });

  it("refuses a locked Tier 2 item with no language item id", async () => {
    repository.findBridgeItem.mockResolvedValue(queueRow({ language_item_id: null }));

    await expect(service.complete(USER, ITEM_ID)).rejects.toBeInstanceOf(BridgeTierLockedError);
    expect(repository.markBridgeItemCompleted).not.toHaveBeenCalled();
  });

  it("clears the lock and completes when digital_recognition studyCount > 0 (decision: getStudiedSet)", async () => {
    repository.findBridgeItem.mockResolvedValue(queueRow());
    repository.listLearnerRows.mockResolvedValue([
      {
        itemType: "character",
        itemId: "好",
        skillDimension: "digital_recognition",
        studyCount: 1,
      },
    ]);

    const item = await service.complete(USER, ITEM_ID);

    expect(repository.markBridgeItemCompleted).toHaveBeenCalledWith(USER, ITEM_ID);
    expect(item.unlockStatus).toBe("completed");
    expect(item.bridgeItemId).toBe(ITEM_ID);
  });
});
