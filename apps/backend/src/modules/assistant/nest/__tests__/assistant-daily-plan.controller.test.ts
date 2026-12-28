/**
 * @file apps/backend/src/modules/assistant/nest/__tests__/assistant-daily-plan.controller.test.ts
 * @description Controller tests for `GET /v1/assistant/daily-plan` (Epic 44 / Story 44-04): the `{ success, data }`
 *   envelope, the usage identity passed to the service (a registered learner or a guest), the 500 `LOAD_ERROR` mapping
 *   for an unexpected failure, and the optional-auth guard. The service is a fake; its behaviour is covered by
 *   DailyPlanService.test.ts.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { HttpException, InternalServerErrorException } from "@nestjs/common";
import type { Request } from "express";
import type { ContentDailyPlanSummary } from "@mandarin/shared-types";
import { OptionalAuthGuard } from "../../../../nest/guards/optional-auth.guard.js";
import { AssistantNestController } from "../assistant-nest.controller.js";
import { ExplainService } from "../../services/ExplainService.js";
import { AssistantFeedbackService } from "../../services/AssistantFeedbackService.js";
import { GenerateContentService } from "../../services/GenerateContentService.js";
import { DailyPlanService } from "../../services/DailyPlanService.js";
import { DailyStepListService } from "../../services/DailyStepListService.js";

/** Nest's `@UseGuards` metadata key (`@nestjs/common/constants` GUARDS_METADATA). */
const GUARDS_METADATA = "__guards__";

const PLAN: ContentDailyPlanSummary = {
  utcDay: "2026-12-21",
  tasks: [
    { kind: "review_due", count: 3, available: true },
    { kind: "new_words", count: 5, available: true },
    { kind: "made_for_you", count: null, available: true },
  ],
  summaryText: "You have 3 reviews and 5 new words today.",
  nudge: null,
};

function authedRequest(userId: string): Request {
  return { userId, headers: {}, cookies: {} } as unknown as Request;
}

function guestRequest(): Request {
  return { headers: {}, cookies: {} } as unknown as Request;
}

describe("AssistantNestController GET /v1/assistant/daily-plan (Story 44-04)", () => {
  let getPlan: ReturnType<typeof vi.fn>;
  let controller: AssistantNestController;

  beforeEach(() => {
    getPlan = vi.fn();
    controller = new AssistantNestController(
      { explain: vi.fn() } as unknown as ExplainService,
      { submit: vi.fn() } as unknown as AssistantFeedbackService,
      { generate: vi.fn() } as unknown as GenerateContentService,
      { getPlan } as unknown as DailyPlanService,
      { getStepList: vi.fn() } as unknown as DailyStepListService,
    );
  });

  it("returns the { success, data } envelope from the service", async () => {
    getPlan.mockResolvedValueOnce(PLAN);

    const result = await controller.dailyPlan(authedRequest("user-1"));

    expect(result).toEqual({ success: true, data: PLAN });
  });

  it("passes the registered learner's identity to the service", async () => {
    getPlan.mockResolvedValueOnce(PLAN);

    await controller.dailyPlan(authedRequest("user-1"));

    expect(getPlan).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1" }));
  });

  it("passes a guest's identity to the service with no userId", async () => {
    getPlan.mockResolvedValueOnce({ ...PLAN, summaryText: null });

    const result = await controller.dailyPlan(guestRequest());

    expect(getPlan).toHaveBeenCalledWith(expect.objectContaining({ userId: null }));
    expect(result.data.summaryText).toBeNull();
  });

  it("maps an unexpected service failure to 500 LOAD_ERROR", async () => {
    getPlan.mockRejectedValueOnce(new Error("db down"));

    const caught = await controller
      .dailyPlan(authedRequest("user-1"))
      .catch((error: unknown) => error);

    expect(caught).toBeInstanceOf(InternalServerErrorException);
    expect((caught as HttpException).getResponse()).toEqual({
      code: "LOAD_ERROR",
      message: "Failed to load daily plan",
    });
  });

  it("uses OptionalAuthGuard so a guest may reach the plan", () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      AssistantNestController.prototype.dailyPlan,
    ) as unknown[];
    expect(guards).toContain(OptionalAuthGuard);
  });
});
