/**
 * @file apps/backend/src/modules/study/nest/__tests__/study-nest.controller.test.ts
 * @description Unit tests for `StudyNestController` (Epic 35 / Story 35-5):
 *   limit validation at the controller boundary (default 20, integer range
 *   10–50, 400 `VALIDATION_ERROR`), identity mapping (registered vs guest),
 *   service delegation and the 500 `LOAD_FAILED` envelope.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import type { StudyQueueResponse } from "@mandarin/shared-types";
import {
  parseStudyQueueLimit,
  STUDY_QUEUE_DEFAULT_LIMIT,
  StudyNestController,
} from "../study-nest.controller.js";

vi.mock("../../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

function makeReq(overrides: Record<string, unknown> = {}): Request {
  return {
    userId: undefined,
    body: {},
    query: {},
    params: {},
    headers: {},
    ...overrides,
  } as unknown as Request;
}

const RESPONSE: StudyQueueResponse = {
  activeTrack: null,
  skillWeights: {
    listening_speaking: { min: 0.4, max: 0.5 },
    reading_recognition: { min: 0.4, max: 0.45 },
    writing: { min: 0.1, max: 0.15 },
  },
  bands: [],
  blocks: [],
  degraded: false,
};

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error("expected rejection");
    },
    (error: unknown) => error,
  );
}

function expectValidationError(error: unknown): void {
  expect(error).toBeInstanceOf(BadRequestException);
  const exception = error as BadRequestException;
  expect(exception.getStatus()).toBe(400);
  expect(exception.getResponse()).toEqual({
    code: "VALIDATION_ERROR",
    message: "Failed to validate study queue limit",
  });
}

describe("parseStudyQueueLimit (Epic 35 / Story 35-5)", () => {
  it("defaults to 20 when the query parameter is absent", () => {
    expect(STUDY_QUEUE_DEFAULT_LIMIT).toBe(20);
    expect(parseStudyQueueLimit(undefined)).toBe(20);
  });

  it("accepts the inclusive integer bounds 10..50", () => {
    expect(parseStudyQueueLimit("10")).toBe(10);
    expect(parseStudyQueueLimit("20")).toBe(20);
    expect(parseStudyQueueLimit("50")).toBe(50);
  });

  it.each([
    ["below minimum", "9"],
    ["above maximum", "51"],
    ["zero", "0"],
    ["negative", "-10"],
    ["decimal", "10.5"],
    ["non-numeric", "abc"],
    ["empty string", ""],
    ["whitespace padded", " 20"],
    ["repeated query array", ["20", "30"]],
  ])("rejects %s with 400 VALIDATION_ERROR", (_label, raw) => {
    let error: unknown;
    try {
      parseStudyQueueLimit(raw);
    } catch (caught) {
      error = caught;
    }
    expectValidationError(error);
  });
});

describe("StudyNestController.getQueue", () => {
  let service: { getQueue: ReturnType<typeof vi.fn> };
  let controller: StudyNestController;

  beforeEach(() => {
    service = { getQueue: vi.fn().mockResolvedValue(RESPONSE) };
    controller = new StudyNestController(service as never);
  });

  it("delegates a registered caller's identity and the default limit", async () => {
    const result = await controller.getQueue(undefined, makeReq({ userId: "user-1" }));

    expect(result).toBe(RESPONSE);
    expect(service.getQueue).toHaveBeenCalledWith({ userId: "user-1" }, 20);
  });

  it("passes an explicit valid limit through and maps a guest to a null identity", async () => {
    await controller.getQueue("50", makeReq());

    expect(service.getQueue).toHaveBeenCalledWith(null, 50);
  });

  it("rejects an invalid limit before calling the service", async () => {
    const error = await captureError(controller.getQueue("9", makeReq({ userId: "user-1" })));

    expectValidationError(error);
    expect(service.getQueue).not.toHaveBeenCalled();
  });

  it("maps an unexpected service failure to 500 LOAD_FAILED", async () => {
    service.getQueue.mockRejectedValue(new Error("db down"));

    const error = await captureError(controller.getQueue(undefined, makeReq({ userId: "user-1" })));

    expect(error).toBeInstanceOf(InternalServerErrorException);
    const exception = error as InternalServerErrorException;
    expect(exception.getStatus()).toBe(500);
    expect(exception.getResponse()).toEqual({
      code: "LOAD_FAILED",
      message: "Failed to load study queue",
    });
  });
});
