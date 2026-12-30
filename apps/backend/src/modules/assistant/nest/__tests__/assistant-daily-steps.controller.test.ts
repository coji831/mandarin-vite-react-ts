/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/assistant-daily-steps.controller.test.ts
 * @description Controller tests for `GET /v1/assistant/daily-steps` (Epic 51 / Story 51-2): the `{ success, data }`
 *   envelope, the usage identity passed to the service (a registered learner or a guest), the 500 `LOAD_ERROR`
 *   mapping, and the optional-auth guard. The service is a fake; its rule is covered by DailyStepListService.test.ts.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, HttpException, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import type { DailyStepList } from "@mandarin/shared-types";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { AssistantNestController } from "../assistant-nest.controller.js";
import { ExplainService } from "../../services/ExplainService.js";
import { AssistantFeedbackService } from "../../services/AssistantFeedbackService.js";
import { GenerateContentService } from "../../services/GenerateContentService.js";
import { DailyPlanService } from "../../services/DailyPlanService.js";
import { DailyStepListService } from "../../services/DailyStepListService.js";

const GUARDS_METADATA = "__guards__";

const STEP_LIST: DailyStepList = {
  steps: [
    { kind: "review_due", count: 14, estimateMinutes: 8 },
    { kind: "new_words", count: 5, estimateMinutes: 4 },
  ],
  totalEstimateMinutes: 12,
  newWordsLeft: 120,
  dueTomorrow: 10,
  daysSinceLastActivity: 0,
};

function authedRequest(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}

function guestRequest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("AssistantNestController GET /v1/assistant/daily-steps (Story 51-2)", () => {
  let getStepList: ReturnType<typeof vi.fn>;
  let controller: AssistantNestController;

  beforeEach(() => {
    getStepList = vi.fn();
    controller = new AssistantNestController(
      { explain: vi.fn() } as unknown as ExplainService,
      { submit: vi.fn() } as unknown as AssistantFeedbackService,
      { generate: vi.fn() } as unknown as GenerateContentService,
      { getPlan: vi.fn() } as unknown as DailyPlanService,
      { getStepList } as unknown as DailyStepListService,
    );
  });

  it("returns the { success, data } envelope from the service", async () => {
    getStepList.mockResolvedValueOnce(STEP_LIST);

    const result = await controller.dailyStepList(undefined, authedRequest("user-1"));

    expect(result).toEqual({ success: true, data: STEP_LIST });
  });

  it("passes the registered learner's identity to the service", async () => {
    getStepList.mockResolvedValueOnce(STEP_LIST);

    await controller.dailyStepList(undefined, authedRequest("user-1"));

    expect(getStepList).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1" }), 0);
  });

  it("passes a guest's identity to the service with no userId", async () => {
    getStepList.mockResolvedValueOnce({ steps: [], totalEstimateMinutes: 0 });

    const result = await controller.dailyStepList(undefined, guestRequest());

    expect(getStepList).toHaveBeenCalledWith(expect.objectContaining({ userId: null }), 0);
    expect(result.data).toEqual({ steps: [], totalEstimateMinutes: 0 });
  });

  it("passes tzOffsetMinutes to the service and defaults it to 0 (Story 54-6)", async () => {
    getStepList.mockResolvedValue(STEP_LIST);

    await controller.dailyStepList("540", authedRequest("user-1"));
    expect(getStepList).toHaveBeenLastCalledWith(expect.anything(), 540);

    await controller.dailyStepList(undefined, authedRequest("user-1"));
    expect(getStepList).toHaveBeenLastCalledWith(expect.anything(), 0);
  });

  it("answers 400 VALIDATION_ERROR for a tzOffsetMinutes outside -840 to 840 (Story 54-6)", async () => {
    let caught: unknown;
    try {
      await controller.dailyStepList("841", authedRequest("user-1"));
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(BadRequestException);
    expect(getStepList).not.toHaveBeenCalled();
  });

  it("maps an unexpected service failure to 500 LOAD_ERROR", async () => {
    getStepList.mockRejectedValueOnce(new Error("db down"));

    const caught = await controller
      .dailyStepList(undefined, authedRequest("user-1"))
      .catch((error: unknown) => error);

    expect(caught).toBeInstanceOf(InternalServerErrorException);
    expect((caught as HttpException).getResponse()).toEqual({
      code: "LOAD_ERROR",
      message: "Failed to load daily step list",
    });
  });

  it("uses OptionalAuthGuard so a guest may reach the step list", () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      AssistantNestController.prototype.dailyStepList,
    ) as unknown[];
    expect(guards).toContain(OptionalAuthGuard);
  });
});
