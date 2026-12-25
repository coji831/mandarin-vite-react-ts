/**
 * @file apps/backend/src/modules/goal-router/nest/__tests__/goal-router.module.test.ts
 * @description Nest DI wiring test for `GoalRouterModule` (Epic 30 / Story 30-3):
 *   the module compiles on its own, resolves `GoalRouterService` and the
 *   controller, and reaches `LearnerTrackService` through `ProgressionModule`
 *   (the sole track writer).
 */
import { describe, it, expect } from "vitest";
import { Test } from "@nestjs/testing";

// Hermetic env — set BEFORE the dynamic imports evaluate the module graph.
process.env.REDIS_URL = "";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? "test-jwt-secret-for-unit-tests";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "test-jwt-refresh-secret";

const { GoalRouterModule } = await import("../goal-router.module.js");
const { GoalRouterNestController } = await import("../goal-router-nest.controller.js");
const { GoalRouterService } = await import("../../services/GoalRouterService.js");
const { LoopPreviewService } = await import("../../services/LoopPreviewService.js");
const { StandardHskLoopPreviewProvider } =
  await import("../../providers/StandardHskLoopPreviewProvider.js");
const { FastCasualLoopPreviewProvider } =
  await import("../../providers/FastCasualLoopPreviewProvider.js");
const { LOOP_PREVIEW_PROVIDER_MAP } = await import("../../types/index.js");
const { LearnerTrackService } = await import("../../../progression/index.js");
const { ActivityService } = await import("../../../activity/index.js");

describe("GoalRouterModule DI wiring (Story 30-3, Story 35-13)", () => {
  it("resolves the controller, GoalRouterService, LearnerTrackService and ActivityService", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [GoalRouterModule],
    }).compile();

    try {
      expect(moduleRef.get(GoalRouterNestController)).toBeInstanceOf(GoalRouterNestController);
      expect(moduleRef.get(GoalRouterService)).toBeInstanceOf(GoalRouterService);
      expect(moduleRef.get(LearnerTrackService)).toBeInstanceOf(LearnerTrackService);
      expect(moduleRef.get(ActivityService)).toBeInstanceOf(ActivityService);
    } finally {
      await moduleRef.close();
    }
  });

  it("wires the loop preview provider map with both real providers (Story 38-5)", async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [GoalRouterModule],
    }).compile();

    try {
      const standardHsk = moduleRef.get(StandardHskLoopPreviewProvider);
      expect(standardHsk).toBeInstanceOf(StandardHskLoopPreviewProvider);
      expect(moduleRef.get(LoopPreviewService)).toBeInstanceOf(LoopPreviewService);
      const fastCasual = moduleRef.get(FastCasualLoopPreviewProvider);
      expect(fastCasual).toBeInstanceOf(FastCasualLoopPreviewProvider);
      expect(moduleRef.get(LOOP_PREVIEW_PROVIDER_MAP)).toEqual({ standardHsk, fastCasual });
    } finally {
      await moduleRef.close();
    }
  });
});
