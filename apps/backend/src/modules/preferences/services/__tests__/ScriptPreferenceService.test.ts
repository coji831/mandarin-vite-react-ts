/**
 * @file apps/backend/src/modules/preferences/services/__tests__/ScriptPreferenceService.test.ts
 * @description Story 49-2: the default script, the write path and the empty-user guard. The store is a fake.
 */
import { describe, it, expect, vi } from "vitest";
import { ScriptPreferenceService } from "../ScriptPreferenceService.js";
import type { ScriptPreferenceStore } from "../../types/script-preference.js";

function storeOf(stored: string | null): ScriptPreferenceStore {
  return {
    find: vi.fn().mockResolvedValue(stored),
    save: vi.fn().mockResolvedValue(undefined),
  };
}

describe("ScriptPreferenceService", () => {
  it.each([
    [null, "simplified"],
    ["simplified", "simplified"],
    ["traditional", "traditional"],
    ["bopomofo", "simplified"],
  ])("reads a stored %j as %s", async (stored, script) => {
    expect(await new ScriptPreferenceService(storeOf(stored)).get("u1")).toEqual({ script });
  });

  it("saves through the store and returns the choice", async () => {
    const store = storeOf(null);
    expect(await new ScriptPreferenceService(store).set("u1", "traditional")).toEqual({
      script: "traditional",
    });
    expect(store.save).toHaveBeenCalledWith("u1", "traditional");
  });

  it("rejects an empty user id without touching the store", async () => {
    const store = storeOf(null);
    const service = new ScriptPreferenceService(store);
    await expect(service.get("")).rejects.toThrow("Failed to access script preference");
    await expect(service.set("", "traditional")).rejects.toThrow(
      "Failed to access script preference",
    );
    expect(store.find).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });
});
