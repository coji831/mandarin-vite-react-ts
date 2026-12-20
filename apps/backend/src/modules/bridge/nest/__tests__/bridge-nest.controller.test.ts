/**
 * @file apps/backend/src/modules/bridge/nest/__tests__/bridge-nest.controller.test.ts
 * @description Epic 41 / Story 41-4: `POST /v1/bridge/confirm` controller contract. The service is
 *   mocked. Covers the Idempotency-Key boundary (400), the guest path (no write, no wall), the
 *   not-Fast-Casual conflict (409) and the unexpected-failure envelope (500).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from "@nestjs/common";
import type { Request } from "express";
import { BridgeNestController } from "../bridge-nest.controller.js";
import {
  BridgeNotFastCasualError,
  type BridgeConfirmService,
} from "../../services/BridgeConfirmService.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

function makeReq(userId: string | undefined): Request {
  return { userId } as unknown as Request;
}

describe("BridgeNestController (Epic 41 / Story 41-4)", () => {
  let confirmService: { confirm: ReturnType<typeof vi.fn> };
  let controller: BridgeNestController;

  beforeEach(() => {
    confirmService = { confirm: vi.fn() };
    controller = new BridgeNestController(confirmService as unknown as BridgeConfirmService);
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
