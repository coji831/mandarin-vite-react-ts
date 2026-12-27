/**
 * @file apps/backend/src/modules/preferences/services/__tests__/FocusPreferenceService.test.ts
 * @description Epic 51 / Story 51-1: the default focus, the write path and the empty-user guard. The store is a fake.
 */
import { describe, it, expect, vi } from "vitest";
import { FocusPreferenceService } from "../FocusPreferenceService.js";
import type { FocusStore } from "../../types/focus-preference.js";

function storeOf(stored: string | null): FocusStore {
  return {
    find: vi.fn().mockResolvedValue(stored),
    save: vi.fn().mockResolvedValue(undefined),
  };
}

describe("FocusPreferenceService", () => {
  it.each([
    [null, "everyday"],
    ["everyday", "everyday"],
    ["hsk", "hsk"],
    ["mock", "everyday"],
  ])("reads a stored %j as %s", async (stored, focus) => {
    expect(await new FocusPreferenceService(storeOf(stored)).get("u1")).toEqual({ focus });
  });

  it("saves through the store and returns the choice", async () => {
    const store = storeOf(null);
    expect(await new FocusPreferenceService(store).set("u1", "hsk")).toEqual({ focus: "hsk" });
    expect(store.save).toHaveBeenCalledWith("u1", "hsk");
  });

  it.each([
    ["get", (service: FocusPreferenceService) => service.get("")],
    ["set", (service: FocusPreferenceService) => service.set("", "hsk")],
  ])("%s rejects an empty user id before the store is touched", async (_name, call) => {
    const store = storeOf(null);
    await expect(call(new FocusPreferenceService(store))).rejects.toThrow(
      "Failed to access focus preference: userId is required",
    );
    expect(store.find).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });
});
