/**
 * @file services/__tests__/toneGateStorage.test.ts
 * @description Tests for resumable tone-gate progress storage (Epic 31 Story
 * 31-8): one device-local key, corrupt-value tolerance, and best-effort writes.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TONE_GATE_STORAGE_KEY,
  clearToneGateProgress,
  readToneGateProgress,
  saveToneGateProgress,
} from "../toneGateStorage";

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("toneGateStorage", () => {
  it("uses the one documented device-local key", () => {
    expect(TONE_GATE_STORAGE_KEY).toBe("pinyinpal.toneGate.v1");
  });

  it("saves and reads resumable progress", () => {
    saveToneGateProgress({ step: 3, drillIndex: 5 });
    expect(JSON.parse(localStorage.getItem(TONE_GATE_STORAGE_KEY) ?? "null")).toEqual({
      step: 3,
      drillIndex: 5,
    });
    expect(readToneGateProgress()).toEqual({ step: 3, drillIndex: 5 });
  });

  it("clears the stored progress", () => {
    saveToneGateProgress({ step: 2, drillIndex: 0 });
    clearToneGateProgress();
    expect(readToneGateProgress()).toBeNull();
  });

  it("degrades to null for corrupt, partial or out-of-range values", () => {
    expect(readToneGateProgress()).toBeNull();

    for (const raw of [
      "not json",
      "null",
      "[]",
      JSON.stringify({ step: 4, drillIndex: 0 }),
      JSON.stringify({ step: 1, drillIndex: -1 }),
      JSON.stringify({ step: 1, drillIndex: "2" }),
      JSON.stringify({ step: 1 }),
    ]) {
      localStorage.setItem(TONE_GATE_STORAGE_KEY, raw);
      expect(readToneGateProgress()).toBeNull();
    }
  });

  it("swallows storage write failures (best-effort resume)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => saveToneGateProgress({ step: 1, drillIndex: 0 })).not.toThrow();
    expect(readToneGateProgress()).toBeNull();
  });
});
