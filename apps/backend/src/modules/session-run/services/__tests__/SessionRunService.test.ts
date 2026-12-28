/**
 * @file apps/backend/src/modules/session-run/services/__tests__/SessionRunService.test.ts
 * @description Story 51-9: the service reads, saves and clears one learner's run through the store seam.
 */
import { describe, it, expect, vi } from "vitest";
import { SessionRunService } from "../SessionRunService.js";
import type { SessionRunStore } from "../../types/session-run.js";

function fakeStore(): SessionRunStore {
  return {
    find: vi.fn(async () => null),
    upsert: vi.fn(async (_userId, update) => ({
      ...update,
      updatedAt: "2026-12-28T00:00:00.000Z",
    })),
    remove: vi.fn(async () => undefined),
  };
}

describe("SessionRunService", () => {
  it("returns { run: null } when nothing is saved", async () => {
    const store = fakeStore();
    expect(await new SessionRunService(store).get("u1")).toEqual({ run: null });
    expect(store.find).toHaveBeenCalledWith("u1");
  });

  it("returns the saved position with its update time", async () => {
    const store = fakeStore();
    vi.mocked(store.find).mockResolvedValueOnce({
      itemIndex: 2,
      step: "read",
      state: null as never,
      updatedAt: "2026-12-27T10:00:00.000Z",
    });
    expect(await new SessionRunService(store).get("u1")).toEqual({
      run: { itemIndex: 2, step: "read", state: null, updatedAt: "2026-12-27T10:00:00.000Z" },
    });
  });

  it("saves the position and returns it as stored", async () => {
    const store = fakeStore();
    const result = await new SessionRunService(store).save("u1", {
      itemIndex: 1,
      step: "answer",
      state: null as never,
    });
    expect(store.upsert).toHaveBeenCalledWith("u1", {
      itemIndex: 1,
      step: "answer",
      state: null as never,
    });
    expect(result).toEqual({
      run: { itemIndex: 1, step: "answer", state: null, updatedAt: "2026-12-28T00:00:00.000Z" },
    });
  });

  it("clears the saved run and returns { run: null }", async () => {
    const store = fakeStore();
    expect(await new SessionRunService(store).clear("u1")).toEqual({ run: null });
    expect(store.remove).toHaveBeenCalledWith("u1");
  });

  it.each([
    ["an empty", ""],
    ["a non-string", 7],
  ])("rejects %s user id before it reaches the store", async (_label, userId) => {
    const store = fakeStore();
    const service = new SessionRunService(store);
    await expect(service.get(userId as string)).rejects.toThrow(
      "Failed to access session run: userId is required",
    );
    await expect(
      service.save(userId as string, { itemIndex: 0, step: "front", state: null as never }),
    ).rejects.toThrow("Failed to access session run");
    await expect(service.clear(userId as string)).rejects.toThrow("Failed to access session run");
    expect(store.find).not.toHaveBeenCalled();
    expect(store.upsert).not.toHaveBeenCalled();
    expect(store.remove).not.toHaveBeenCalled();
  });
});
