/**
 * @file apps/backend/src/modules/bridge/nest/__tests__/bridge-nest.controller.test.ts
 * @description Epic 41 / Story 41-4: `POST /v1/bridge/confirm` controller contract (and 41-7 carryover read). The service is
 *   mocked. Covers the Idempotency-Key boundary (400), the guest path (no write, no wall), the
 *   not-Fast-Casual conflict (409) and the unexpected-failure envelope (500).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import type { Request } from "express";
import { BridgeNestController } from "../bridge-nest.controller.js";
import {
  BridgeNotFastCasualError,
  type BridgeConfirmService,
} from "../../services/BridgeConfirmService.js";
import type { BridgeCarryoverService } from "../../services/BridgeCarryoverService.js";
import type { BridgeQueueService } from "../../services/BridgeQueueService.js";
import {
  BridgeItemNotFoundError,
  BridgeTierLockedError,
  type BridgeItemCompleteService,
} from "../../services/BridgeItemCompleteService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

function makeReq(userId: string | undefined): Request {
  return { userId } as unknown as Request;
}

const ITEM_ID = "3f2b8c1e-9d4a-4b7e-8f10-2a6c5d9e7b41";

describe("BridgeNestController (Epic 41 / Story 41-4)", () => {
  let confirmService: { confirm: ReturnType<typeof vi.fn> };
  let itemCompleteService: { complete: ReturnType<typeof vi.fn> };
  let controller: BridgeNestController;

  beforeEach(() => {
    confirmService = { confirm: vi.fn() };
    itemCompleteService = { complete: vi.fn() };
    controller = new BridgeNestController(
      confirmService as unknown as BridgeConfirmService,
      itemCompleteService as unknown as BridgeItemCompleteService,
      { read: vi.fn() } as unknown as BridgeCarryoverService,
      { read: vi.fn() } as unknown as BridgeQueueService,
    );
  });

  it("rejects a missing Idempotency-Key with 400 VALIDATION_ERROR before any work", async () => {
    const error = await controller.confirm(undefined, makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to validate Idempotency-Key header",
    });
    expect(confirmService.confirm).not.toHaveBeenCalled();
  });

  it("rejects a blank or over-long Idempotency-Key with 400", async () => {
    await expect(controller.confirm("   ", makeReq("user-1"))).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(controller.confirm("x".repeat(129), makeReq("user-1"))).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(confirmService.confirm).not.toHaveBeenCalled();
  });

  it("returns nothing for a guest (no write, not a 401 wall)", async () => {
    const result = await controller.confirm("key-1", makeReq(undefined));

    expect(result).toEqual({ transition: null, replayed: false });
    expect(confirmService.confirm).not.toHaveBeenCalled();
  });

  it("passes the trimmed key and the learner id to the service", async () => {
    const body = { transition: null, replayed: false };
    confirmService.confirm.mockResolvedValue(body);

    const result = await controller.confirm("  key-1  ", makeReq("user-1"));

    expect(confirmService.confirm).toHaveBeenCalledWith("user-1", "key-1");
    expect(result).toBe(body);
  });

  it("maps a not-Fast-Casual learner to 409 BRIDGE_NOT_FAST_CASUAL", async () => {
    confirmService.confirm.mockRejectedValue(new BridgeNotFastCasualError());

    const error = await controller.confirm("key-1", makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse()).toEqual({
      code: "BRIDGE_NOT_FAST_CASUAL",
      message: "Failed to confirm bridge transition",
    });
  });

  it("maps an unexpected failure to 500 UPDATE_FAILED", async () => {
    confirmService.confirm.mockRejectedValue(new Error("db down"));

    const error = await controller.confirm("key-1", makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.getResponse()).toEqual({
      code: "UPDATE_FAILED",
      message: "Failed to confirm bridge transition",
    });
  });
});

describe("BridgeNestController.complete (Epic 41 / Story 41-5)", () => {
  let confirmService: { confirm: ReturnType<typeof vi.fn> };
  let itemCompleteService: { complete: ReturnType<typeof vi.fn> };
  let controller: BridgeNestController;

  beforeEach(() => {
    confirmService = { confirm: vi.fn() };
    itemCompleteService = { complete: vi.fn() };
    controller = new BridgeNestController(
      confirmService as unknown as BridgeConfirmService,
      itemCompleteService as unknown as BridgeItemCompleteService,
      { read: vi.fn() } as unknown as BridgeCarryoverService,
      { read: vi.fn() } as unknown as BridgeQueueService,
    );
  });

  it("rejects a malformed bridge_item_id with 400 VALIDATION_ERROR before any work", async () => {
    const error = await controller.complete("not-a-uuid", makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.getResponse()).toEqual({
      code: "VALIDATION_ERROR",
      message: "Failed to validate bridge item id",
    });
    expect(itemCompleteService.complete).not.toHaveBeenCalled();
  });

  it("returns { item: null } for a guest with no write (not a 401 wall)", async () => {
    const result = await controller.complete(ITEM_ID, makeReq(undefined));

    expect(result).toEqual({ item: null });
    expect(itemCompleteService.complete).not.toHaveBeenCalled();
  });

  it("returns the completed item for an unlocked item (AC: unlock_status becomes completed)", async () => {
    const item = {
      bridgeItemId: ITEM_ID,
      transitionId: "t-1",
      tier: "tier_1_recognition",
      languageItemId: "好",
      grammarPatternId: null,
      unlockStatus: "completed",
      scheduledDayOffset: 0,
    };
    itemCompleteService.complete.mockResolvedValue(item);

    const result = await controller.complete(ITEM_ID, makeReq("user-1"));

    expect(itemCompleteService.complete).toHaveBeenCalledWith("user-1", ITEM_ID);
    expect(result).toEqual({ item });
  });

  it("maps a locked Tier 2 item to 409 BRIDGE_TIER_LOCKED (AC8)", async () => {
    itemCompleteService.complete.mockRejectedValue(new BridgeTierLockedError());

    const error = await controller.complete(ITEM_ID, makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse()).toEqual({
      code: "BRIDGE_TIER_LOCKED",
      message: "Failed to complete bridge item",
    });
  });

  it("maps an item not owned by the learner to 404 NOT_FOUND", async () => {
    itemCompleteService.complete.mockRejectedValue(new BridgeItemNotFoundError());

    const error = await controller.complete(ITEM_ID, makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(NotFoundException);
    expect(error.getResponse()).toEqual({
      code: "NOT_FOUND",
      message: "Failed to complete bridge item",
    });
  });

  it("maps an unexpected failure to 500 UPDATE_FAILED", async () => {
    itemCompleteService.complete.mockRejectedValue(new Error("db down"));

    const error = await controller.complete(ITEM_ID, makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.getResponse()).toEqual({
      code: "UPDATE_FAILED",
      message: "Failed to complete bridge item",
    });
  });
});

describe("BridgeNestController.carryover (Epic 41 / Story 41-7 prerequisite)", () => {
  let carryoverService: { read: ReturnType<typeof vi.fn> };
  let controller: BridgeNestController;

  beforeEach(() => {
    carryoverService = { read: vi.fn() };
    controller = new BridgeNestController(
      { confirm: vi.fn() } as unknown as BridgeConfirmService,
      { complete: vi.fn() } as unknown as BridgeItemCompleteService,
      carryoverService as unknown as BridgeCarryoverService,
      { read: vi.fn() } as unknown as BridgeQueueService,
    );
  });

  it("returns { carryover: null } for a guest with no read (not a 401 wall)", async () => {
    const result = await controller.carryover(makeReq(undefined));

    expect(result).toEqual({ carryover: null });
    expect(carryoverService.read).not.toHaveBeenCalled();
  });

  it("returns the carryover summary for a signed-in learner", async () => {
    const summary = {
      carriedAudioCount: 4,
      carriedRecognitionCount: 7,
      residualByTier: {
        tier_1_recognition: 10,
        tier_2_handwriting: 5,
        tier_3_grammar: 3,
        tier_4_unseen_hsk: 20,
      },
    };
    carryoverService.read.mockResolvedValue(summary);

    const result = await controller.carryover(makeReq("user-1"));

    expect(carryoverService.read).toHaveBeenCalledWith("user-1");
    expect(result).toEqual({ carryover: summary });
  });

  it("returns zeros for an empty learner (no rows) without error", async () => {
    carryoverService.read.mockResolvedValue({
      carriedAudioCount: 0,
      carriedRecognitionCount: 0,
      residualByTier: {
        tier_1_recognition: 0,
        tier_2_handwriting: 0,
        tier_3_grammar: 0,
        tier_4_unseen_hsk: 0,
      },
    });

    const result = await controller.carryover(makeReq("user-empty"));

    expect(result).toEqual({
      carryover: {
        carriedAudioCount: 0,
        carriedRecognitionCount: 0,
        residualByTier: {
          tier_1_recognition: 0,
          tier_2_handwriting: 0,
          tier_3_grammar: 0,
          tier_4_unseen_hsk: 0,
        },
      },
    });
  });

  it("maps an unexpected read failure to 500 LOAD_FAILED", async () => {
    carryoverService.read.mockRejectedValue(new Error("db down"));

    const error = await controller.carryover(makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.getResponse()).toEqual({
      code: "LOAD_FAILED",
      message: "Failed to load bridge carryover",
    });
  });
});

describe("BridgeNestController.queue (Epic 41 / Story 41-8 prerequisite)", () => {
  let queueService: { read: ReturnType<typeof vi.fn> };
  let controller: BridgeNestController;

  beforeEach(() => {
    queueService = { read: vi.fn() };
    controller = new BridgeNestController(
      { confirm: vi.fn() } as unknown as BridgeConfirmService,
      { complete: vi.fn() } as unknown as BridgeItemCompleteService,
      { read: vi.fn() } as unknown as BridgeCarryoverService,
      queueService as unknown as BridgeQueueService,
    );
  });

  it("returns { queue: null } for a guest with no read (not a 401 wall)", async () => {
    const result = await controller.queue(makeReq(undefined));

    expect(result).toEqual({ queue: null });
    expect(queueService.read).not.toHaveBeenCalled();
  });

  it("returns the queue items and daily cap for a signed-in learner", async () => {
    const queue = {
      items: [
        {
          bridgeItemId: ITEM_ID,
          tier: "tier_2_handwriting",
          unlockStatus: "locked_pending_recognition",
          languageItemId: "好",
          grammarPatternId: null,
          scheduledDayOffset: 0,
        },
      ],
      dailyBridgeCap: 10,
    };
    queueService.read.mockResolvedValue(queue);

    const result = await controller.queue(makeReq("user-1"));

    expect(queueService.read).toHaveBeenCalledWith("user-1");
    expect(result).toEqual({ queue });
  });

  it("returns an empty items list for an empty learner without error", async () => {
    queueService.read.mockResolvedValue({ items: [], dailyBridgeCap: 10 });

    const result = await controller.queue(makeReq("user-empty"));

    expect(result).toEqual({ queue: { items: [], dailyBridgeCap: 10 } });
  });

  it("maps an unexpected read failure to 500 LOAD_FAILED", async () => {
    queueService.read.mockRejectedValue(new Error("db down"));

    const error = await controller.queue(makeReq("user-1")).catch((e) => e);

    expect(error).toBeInstanceOf(InternalServerErrorException);
    expect(error.getResponse()).toEqual({
      code: "LOAD_FAILED",
      message: "Failed to load bridge queue",
    });
  });
});
