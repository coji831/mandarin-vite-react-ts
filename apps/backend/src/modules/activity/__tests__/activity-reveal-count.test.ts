/**
 * @file apps/backend/src/modules/activity/__tests__/activity-reveal-count.test.ts
 * @description Unit test for the readiness read `ActivityService.countRevealTapsSince`
 * (Epic 40 / Story 40-5). It reads `pinyin_reveal_logged` from the activity store through
 * the repository's count, never through the write path.
 */
import { describe, it, expect, vi } from "vitest";
import { ActivityService } from "../services/ActivityService.js";

vi.mock("../../../shared/utils/logger.js", () => ({
  createLogger: vi.fn(() => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })),
}));

describe("ActivityService.countRevealTapsSince (Epic 40 / Story 40-5)", () => {
  it("counts pinyin_reveal_logged events for the learner since the given instant", async () => {
    const repository = { countSince: vi.fn(async () => 4), insert: vi.fn() };
    const service = new ActivityService(repository as never);
    const since = new Date("2026-12-13T00:00:00Z");

    await expect(service.countRevealTapsSince("user-1", since)).resolves.toBe(4);
    expect(repository.countSince).toHaveBeenCalledWith("user-1", "pinyin_reveal_logged", since);
    expect(repository.insert).not.toHaveBeenCalled();
  });
});
