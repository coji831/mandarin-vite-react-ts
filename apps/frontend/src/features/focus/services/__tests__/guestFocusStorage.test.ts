/**
 * @file features/focus/services/__tests__/guestFocusStorage.test.ts
 * @description Story 51-1: the guest focus in local storage reads everyday when unset or unknown, and never throws.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { GUEST_FOCUS_KEY, readGuestFocus, writeGuestFocus } from "../guestFocusStorage";

describe("guestFocusStorage", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("round-trips hsk and everyday through local storage", () => {
    writeGuestFocus("hsk");
    expect(localStorage.getItem(GUEST_FOCUS_KEY)).toBe("hsk");
    expect(readGuestFocus()).toBe("hsk");
    writeGuestFocus("everyday");
    expect(readGuestFocus()).toBe("everyday");
  });

  it("reads everyday when nothing is stored", () => {
    expect(readGuestFocus()).toBe("everyday");
  });

  it("reads everyday when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readGuestFocus()).toBe("everyday");
  });

  it("does not throw when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => writeGuestFocus("hsk")).not.toThrow();
  });
});
