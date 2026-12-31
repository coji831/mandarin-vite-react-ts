/**
 * @file apps/backend/src/modules/hsk-goal/services/__tests__/HskGoalService.test.ts
 * @description Unit tests for `HskGoalService` (Epic 55 / Story 55-2): a missing goal reads as null, a set goal is
 *   returned as saved, and an empty user id is rejected before the store is reached. The store is a fake.
 */
import { describe, it, expect, vi } from "vitest";
import { HskGoalService } from "../HskGoalService.js";
import type { HskGoalStore } from "../../types/hsk-goal.js";

function fakeStore(initial: 1 | 2 | null = null): HskGoalStore & {
  find: ReturnType<typeof vi.fn>;
  save: ReturnType<typeof vi.fn>;
} {
  let stored = initial;
  return {
    find: vi.fn(async () => stored),
    save: vi.fn(async (_userId: string, level: 1 | 2) => {
      stored = level;
    }),
  };
}

describe("HskGoalService (Story 55-2)", () => {
  it("reads a null level when no goal is set", async () => {
    const service = new HskGoalService(fakeStore(null));
    expect(await service.get("u1")).toEqual({ level: null });
  });

  it("reads the stored level", async () => {
    const service = new HskGoalService(fakeStore(2));
    expect(await service.get("u1")).toEqual({ level: 2 });
  });

  it("saves the level and returns it", async () => {
    const store = fakeStore(null);
    const service = new HskGoalService(store);
    expect(await service.set("u1", 1)).toEqual({ level: 1 });
    expect(store.save).toHaveBeenCalledWith("u1", 1);
  });

  it.each([
    ["get", (s: HskGoalService) => s.get("")],
    ["set", (s: HskGoalService) => s.set("", 1)],
  ])("%s rejects an empty user id before reaching the store", async (_name, call) => {
    const store = fakeStore(null);
    const service = new HskGoalService(store);
    await expect(call(service)).rejects.toThrow("Failed to access HSK goal: userId is required");
    expect(store.find).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });
});
