// @vitest-environment node
/**
 * @file stores/__tests__/nudgePreferenceStore.test.ts
 * @description Store tests (Epic 46 / Story 46-2): load, optimistic save, revert on failure, the body sent.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useNudgePreferenceStore } from "../nudgePreferenceStore";

const fetchPref = vi.fn();
const putPref = vi.fn();
vi.mock("../../services/nudgePreferenceService", () => ({
  fetchNudgePreference: (...a: unknown[]) => fetchPref(...a),
  putNudgePreference: (...a: unknown[]) => putPref(...a),
}));

const state = () => useNudgePreferenceStore.getState();

beforeEach(() => {
  fetchPref.mockReset();
  putPref.mockReset();
  state().reset();
});

describe("nudgePreferenceStore", () => {
  it("starts opted out and idle", () => {
    expect(state().optedIn).toBe(false);
    expect(state().phase).toBe("idle");
  });

  it("load stores the server value", async () => {
    fetchPref.mockResolvedValue({ optedIn: true, timeZone: "UTC" });
    await state().load();
    expect(state().optedIn).toBe(true);
    expect(state().phase).toBe("ready");
  });

  it("load failure flags loadFailed and keeps the default", async () => {
    fetchPref.mockRejectedValue(new Error("x"));
    await state().load();
    expect(state().loadFailed).toBe(true);
    expect(state().optedIn).toBe(false);
  });

  it("save sends optedIn with the zone and keeps the saved value", async () => {
    putPref.mockResolvedValue({ optedIn: true, timeZone: "Asia/Tokyo" });
    await state().save(true, "Asia/Tokyo");
    expect(putPref).toHaveBeenCalledWith({ optedIn: true, timeZone: "Asia/Tokyo" });
    expect(state().optedIn).toBe(true);
    expect(state().saveFailed).toBe(false);
  });

  it("save failure reverts to the previous value", async () => {
    putPref.mockRejectedValue(new Error("x"));
    await state().save(true, "UTC");
    expect(state().optedIn).toBe(false);
    expect(state().saveFailed).toBe(true);
    expect(state().phase).toBe("ready");
  });
});
