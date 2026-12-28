/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/assistant-nest.controller.test.ts
 * @description Unit tests for `AssistantNestController` (Epic 42 / Story 42-6) with in-memory
 *   fakes: feedback accepted and stored, unauthenticated and guest rejection, invalid body
 *   rejection, and the explain route delegating to `ExplainService` with error mapping.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  ServiceUnavailableException,
  UnauthorizedException,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import type { ExplainRequest, ExplainResponse } from "@mandarin/shared-types";
import type { JwtService } from "../../../../shared/infrastructure/security/JwtService.js";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { RequireAuthGuard } from "../../../../nest/guards/require-auth.guard.js";
import { AssistantNestController } from "../assistant-nest.controller.js";
import { ExplainService } from "../../services/ExplainService.js";
import { AssistantFeedbackService } from "../../services/AssistantFeedbackService.js";
import { GenerateContentService } from "../../services/GenerateContentService.js";
import { DailyPlanService } from "../../services/DailyPlanService.js";
import { DailyStepListService } from "../../services/DailyStepListService.js";
import { ExplainGenerationError } from "../../types/explain.js";
import type { AssistantFeedbackStore, NewAssistantFeedbackRow } from "../../types/feedback.js";

/** Nest's `@UseGuards` metadata key (`@nestjs/common/constants` GUARDS_METADATA). */
const GUARDS_METADATA = "__guards__";

class InMemoryFeedbackStore implements AssistantFeedbackStore {
  readonly rows: NewAssistantFeedbackRow[] = [];
  failNext = false;

  async create(row: NewAssistantFeedbackRow): Promise<{ id: string }> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error("db down");
    }
    this.rows.push(row);
    return { id: `fb-${this.rows.length}` };
  }
}

function authedRequest(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}

function guestRequest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("AssistantNestController", () => {
  let store: InMemoryFeedbackStore;
  let explainService: { explain: ReturnType<typeof vi.fn> };
  let controller: AssistantNestController;

  beforeEach(() => {
    store = new InMemoryFeedbackStore();
    explainService = { explain: vi.fn() };
    controller = new AssistantNestController(
      explainService as unknown as ExplainService,
      new AssistantFeedbackService(store),
      { generate: vi.fn() } as unknown as GenerateContentService,
      { getPlan: vi.fn() } as unknown as DailyPlanService,
      { getStepList: vi.fn() } as unknown as DailyStepListService,
    );
  });

  describe("POST /v1/assistant/feedback", () => {
    it("accepts a valid body and stores one row for the authenticated user", async () => {
      const result = await controller.feedback(
        { explainId: "explain-1", note: "  tone looks wrong  " },
        authedRequest("user-1"),
      );

      expect(result).toEqual({ accepted: true });
      expect(store.rows).toEqual([
        { userId: "user-1", explainId: "explain-1", note: "tone looks wrong" },
      ]);
    });

    it("stores a null note when the note is omitted or blank", async () => {
      await controller.feedback({ explainId: "explain-2" }, authedRequest("user-1"));
      await controller.feedback({ explainId: "explain-3", note: "   " }, authedRequest("user-1"));

      expect(store.rows.map((row) => row.note)).toEqual([null, null]);
    });

    it("rejects a request without an authenticated user id (defence in depth)", async () => {
      await expect(
        controller.feedback({ explainId: "explain-1" }, guestRequest()),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(store.rows).toHaveLength(0);
    });

    it("maps a store failure to a 500 with a Failed to message", async () => {
      store.failNext = true;
      const failure = controller.feedback({ explainId: "explain-1" }, authedRequest("user-1"));

      await expect(failure).rejects.toBeInstanceOf(InternalServerErrorException);
      await expect(failure).rejects.toMatchObject({
        response: { code: "INTERNAL_ERROR", message: "Failed to submit feedback" },
      });
    });

    it.each([
      ["a non-object body", "not-an-object", "body must be an object"],
      ["a missing explainId", { note: "x" }, "explainId must be a non-empty string"],
      ["an empty explainId", { explainId: "  " }, "explainId must be a non-empty string"],
      [
        "an oversized explainId",
        { explainId: "e".repeat(65) },
        "explainId must be 64 characters or fewer",
      ],
      ["a non-string note", { explainId: "e1", note: 42 }, "note must be a string"],
      [
        "an oversized note",
        { explainId: "e1", note: "n".repeat(501) },
        "note must be 500 characters or fewer",
      ],
      ["an unknown field", { explainId: "e1", userId: "other" }, 'unknown field "userId"'],
    ])("rejects %s with a 400 and stores nothing", async (_label, body, reason) => {
      const attempt = controller.feedback(body, authedRequest("user-1"));

      await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "VALIDATION_ERROR", message: expect.stringContaining(reason) },
      });
      expect(store.rows).toHaveLength(0);
    });

    it("is guarded by RequireAuthGuard so a guest gets 401 before the handler runs", async () => {
      const guards: unknown[] = Reflect.getMetadata(
        GUARDS_METADATA,
        AssistantNestController.prototype.feedback,
      );
      expect(guards).toContain(RequireAuthGuard);

      const jwtService = {
        verifyAccessToken: vi.fn(),
      } as unknown as JwtService;
      const guard = new RequireAuthGuard(jwtService);
      const context = {
        switchToHttp: () => ({ getRequest: () => guestRequest() }),
      } as unknown as ExecutionContext;

      expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
      expect(jwtService.verifyAccessToken).not.toHaveBeenCalled();
    });
  });

  describe("POST /v1/assistant/explain", () => {
    const body: ExplainRequest = { contentId: "w_00001", kind: "word", level: 1 };
    const response: ExplainResponse = {
      status: "ok",
      source: "cache",
      body: "好 means good.",
      truncated: false,
      explainId: "row-1",
    };

    it("delegates a valid request to ExplainService with the caller's usage context", async () => {
      explainService.explain.mockResolvedValue(response);

      const result = await controller.explain(body, authedRequest("user-1"));

      expect(result).toEqual(response);
      expect(explainService.explain).toHaveBeenCalledWith(body, {
        userId: "user-1",
        guestKey: null,
        idempotencyKey: null,
      });
    });

    it("is guarded by OptionalAuthGuard so guests can read cache and shared rows", () => {
      const guards: unknown[] = Reflect.getMetadata(
        GUARDS_METADATA,
        AssistantNestController.prototype.explain,
      );
      expect(guards).toContain(OptionalAuthGuard);
    });

    it("rejects an invalid body before the service is called", async () => {
      await expect(
        controller.explain(
          { contentId: "w_00001", kind: "sentence", level: 1 },
          authedRequest("u"),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        controller.explain({ contentId: "w_00001", kind: "word", level: 9 }, authedRequest("u")),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(controller.explain(null, authedRequest("u"))).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(explainService.explain).not.toHaveBeenCalled();
    });

    it("returns a quota refusal as the quota_exhausted status, not an error", async () => {
      explainService.explain.mockResolvedValue({ status: "quota_exhausted" });

      await expect(controller.explain(body, authedRequest("u"))).resolves.toEqual({
        status: "quota_exhausted",
      });
    });

    it("answers with HTTP 200 on every explain outcome, including quota_exhausted", () => {
      const httpCode: unknown = Reflect.getMetadata(
        "__httpCode__",
        AssistantNestController.prototype.explain,
      );
      expect(httpCode).toBe(200);
    });

    it("rethrows an HttpException from the service unchanged", async () => {
      const httpError = new HttpException({ code: "RATE_LIMIT" }, 429);
      explainService.explain.mockRejectedValue(httpError);

      await expect(controller.explain(body, authedRequest("u"))).rejects.toBe(httpError);
    });

    it("maps a generation failure to a 503 with a Failed to message", async () => {
      explainService.explain.mockRejectedValue(new ExplainGenerationError("gateway timeout"));

      const attempt = controller.explain(body, authedRequest("u"));
      await expect(attempt).rejects.toBeInstanceOf(ServiceUnavailableException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "SERVICE_UNAVAILABLE", message: "Failed to generate explanation" },
      });
    });

    it("maps an unexpected error to a 500 with a Failed to message", async () => {
      explainService.explain.mockRejectedValue(new Error("boom"));

      const attempt = controller.explain(body, authedRequest("u"));
      await expect(attempt).rejects.toBeInstanceOf(InternalServerErrorException);
      await expect(attempt).rejects.toMatchObject({
        response: { code: "INTERNAL_ERROR", message: "Failed to explain item" },
      });
    });
  });
});
