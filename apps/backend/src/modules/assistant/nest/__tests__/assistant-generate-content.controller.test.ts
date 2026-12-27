/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/assistant-generate-content.controller.test.ts
 * @description Controller tests for `POST /v1/assistant/generate/content` (Epic 44 / Story 44-03): the `{ success, data }`
 *   envelope, boundary validation before any service call, the refusal-to-status mapping (409, 429, 422, 503, 500),
 *   and the optional-auth guard. The builder is a fake; its behaviour is covered by GenerateContentService.test.ts.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { Request } from "express";
import type { GenerateContentRequest, GenerateContentResponse } from "@mandarin/shared-types";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { AssistantNestController } from "../assistant-nest.controller.js";
import { ExplainService } from "../../services/ExplainService.js";
import { AssistantFeedbackService } from "../../services/AssistantFeedbackService.js";
import { GenerateContentService } from "../../services/GenerateContentService.js";
import { DailyPlanService } from "../../services/DailyPlanService.js";
import { DailyStepListService } from "../../services/DailyStepListService.js";
import {
  ContentGenerationError,
  ContentQuotaExhaustedError,
  ContentRejectedError,
  ContentStudiedSetEmptyError,
} from "../../types/generate-content.js";

/** Nest's `@UseGuards` metadata key (`@nestjs/common/constants` GUARDS_METADATA). */
const GUARDS_METADATA = "__guards__";

const VALID_BODY: GenerateContentRequest = { kind: "made_for_you", targetCount: 3 };

/** The next UTC midnight after the pinned refusal instant, as the service derives it. */
const RESET_AT = "2026-12-22T00:00:00.000Z";

const SUCCESS_DATA: GenerateContentResponse = {
  content: {
    contentId: "set-1",
    items: [{ kind: "word", contentId: "w-hello", text: "你好" }],
    sanitized: true,
  },
  quotaRemaining: 0,
  resetAt: "2026-12-22T00:00:00.000Z",
};

function authedRequest(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}

/** Resolves the thrown value of a rejected promise; fails the test when the promise resolves. */
async function caught(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error("Failed to observe rejection: the call resolved");
}

describe("AssistantNestController POST /v1/assistant/generate/content", () => {
  let generate: ReturnType<typeof vi.fn>;
  let controller: AssistantNestController;

  beforeEach(() => {
    generate = vi.fn();
    controller = new AssistantNestController(
      { explain: vi.fn() } as unknown as ExplainService,
      { submit: vi.fn() } as unknown as AssistantFeedbackService,
      { generate } as unknown as GenerateContentService,
      { getPlan: vi.fn() } as unknown as DailyPlanService,
      { getStepList: vi.fn() } as unknown as DailyStepListService,
    );
  });

  describe("success", () => {
    it("returns the { success, data } envelope from the builder", async () => {
      generate.mockResolvedValueOnce(SUCCESS_DATA);

      const result = await controller.generateContent(VALID_BODY, authedRequest("user-1"));

      expect(result).toEqual({ success: true, data: SUCCESS_DATA });
    });

    it("passes the validated request and the usage identity to the builder", async () => {
      generate.mockResolvedValueOnce(SUCCESS_DATA);

      await controller.generateContent(
        { ...VALID_BODY, focus: "grammar" },
        authedRequest("user-1"),
      );

      expect(generate).toHaveBeenCalledWith(
        { kind: "made_for_you", targetCount: 3, focus: "grammar" },
        expect.objectContaining({ userId: "user-1" }),
      );
    });

    it("omits focus from the request when the body does not set it", async () => {
      generate.mockResolvedValueOnce(SUCCESS_DATA);

      await controller.generateContent(VALID_BODY, authedRequest("user-1"));

      const [request] = generate.mock.calls[0] as [GenerateContentRequest];
      expect(request).toEqual({ kind: "made_for_you", targetCount: 3 });
      expect(request).not.toHaveProperty("focus");
    });

    it("accepts the target count bounds 1 and 10", async () => {
      generate.mockResolvedValue(SUCCESS_DATA);

      await controller.generateContent(
        { kind: "made_for_you", targetCount: 1 },
        authedRequest("u"),
      );
      await controller.generateContent(
        { kind: "made_for_you", targetCount: 10 },
        authedRequest("u"),
      );

      expect(generate).toHaveBeenCalledTimes(2);
    });
  });

  describe("boundary validation (fail-fast, before the builder)", () => {
    const invalidBodies: Array<[string, unknown]> = [
      ["a non-object body", "made_for_you"],
      ["an array body", [VALID_BODY]],
      ["an unknown field", { ...VALID_BODY, idempotencyKey: "x" }],
      ["a missing kind", { targetCount: 3 }],
      ["an unsupported kind", { kind: "daily_plan", targetCount: 3 }],
      ["a target count of zero", { kind: "made_for_you", targetCount: 0 }],
      ["a target count above ten", { kind: "made_for_you", targetCount: 11 }],
      ["a fractional target count", { kind: "made_for_you", targetCount: 1.5 }],
      ["a string target count", { kind: "made_for_you", targetCount: "2" }],
      ["a missing target count", { kind: "made_for_you" }],
      ["an unknown focus", { ...VALID_BODY, focus: "sentence" }],
    ];

    for (const [label, body] of invalidBodies) {
      it(`rejects ${label} with a 400 naming the field, before any builder call`, async () => {
        const error = await caught(controller.generateContent(body, authedRequest("user-1")));

        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getStatus()).toBe(400);
        const response = (error as BadRequestException).getResponse() as { message: string };
        expect(response.message).toMatch(/^Failed to generate content: /);
        expect(generate).not.toHaveBeenCalled();
      });
    }
  });

  describe("refusal mapping (no refusal is a success envelope)", () => {
    it("maps an empty studied set to 409 STUDIED_SET_EMPTY", async () => {
      generate.mockRejectedValueOnce(new ContentStudiedSetEmptyError());

      const error = await caught(controller.generateContent(VALID_BODY, authedRequest("user-1")));

      expect(error).toBeInstanceOf(ConflictException);
      expect((error as HttpException).getStatus()).toBe(409);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "STUDIED_SET_EMPTY",
      });
    });

    it("maps quota exhaustion to 429 QUOTA_EXHAUSTED carrying the reason", async () => {
      generate.mockRejectedValueOnce(
        new ContentQuotaExhaustedError("guest_quota_exhausted", RESET_AT),
      );

      const error = await caught(controller.generateContent(VALID_BODY, authedRequest("user-1")));

      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "QUOTA_EXHAUSTED",
        reason: "guest_quota_exhausted",
        resetAt: RESET_AT,
      });
    });

    it("maps a Guardian rejection to 422 CONTENT_REJECTED", async () => {
      generate.mockRejectedValueOnce(new ContentRejectedError(2));

      const error = await caught(controller.generateContent(VALID_BODY, authedRequest("user-1")));

      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect((error as HttpException).getStatus()).toBe(422);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "CONTENT_REJECTED",
      });
    });

    it("maps a gateway failure to 503 with no internal detail", async () => {
      generate.mockRejectedValueOnce(new ContentGenerationError("gateway timeout"));

      const error = await caught(controller.generateContent(VALID_BODY, authedRequest("user-1")));

      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect((error as HttpException).getStatus()).toBe(503);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "SERVICE_UNAVAILABLE",
        message: "Failed to generate content",
      });
    });

    it("maps an unexpected failure to 500 INTERNAL_ERROR", async () => {
      generate.mockRejectedValueOnce(new Error("db down"));

      const error = await caught(controller.generateContent(VALID_BODY, authedRequest("user-1")));

      expect(error).toBeInstanceOf(InternalServerErrorException);
      expect((error as HttpException).getStatus()).toBe(500);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: "INTERNAL_ERROR",
        message: "Failed to generate content",
      });
    });
  });

  describe("route metadata", () => {
    it("uses OptionalAuthGuard so a guest may reach the builder", () => {
      const guards: unknown[] = Reflect.getMetadata(
        GUARDS_METADATA,
        AssistantNestController.prototype.generateContent,
      );
      expect(guards).toContain(OptionalAuthGuard);
    });

    it("answers with HTTP 200 like the other assistant POST routes", () => {
      const httpCode: unknown = Reflect.getMetadata(
        "__httpCode__",
        AssistantNestController.prototype.generateContent,
      );
      expect(httpCode).toBe(200);
    });
  });
});
