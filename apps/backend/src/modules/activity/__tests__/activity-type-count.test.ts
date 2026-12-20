/**
 * @file apps/backend/src/modules/activity/__tests__/activity-type-count.test.ts
 * @description Unit test for the learner-context read `ActivityService.countEventsByType` (Epic 43 / Story 43-04).
 *   It reads grouped counts through the repository's `countByType` and never reaches the write path.
 */
import { describe, it, expect, vi } from "vitest";
import { ActivityService } from "../services/ActivityService.js";

vi.mock("../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

describe("ActivityService.countEventsByType (Epic 43 / Story 43-04)", () => {
  it("returns the grouped counts for the listed types through the repository read", async () => {
    const groups = [{ type: "conversation_turn", count: 3 }];
    const repository = { countByType: vi.fn(async () => groups), insert: vi.fn() };
    const service = new ActivityService(repository as never);

    await expect(service.countEventsByType("user-1", ["conversation_turn"])).resolves.toEqual(
      groups,
    );
    expect(repository.countByType).toHaveBeenCalledWith("user-1", ["conversation_turn"]);
    expect(repository.insert).not.toHaveBeenCalled();
  });
});
