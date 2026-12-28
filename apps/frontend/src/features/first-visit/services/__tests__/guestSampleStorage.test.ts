/**
 * @file features/first-visit/services/__tests__/guestSampleStorage.test.ts
 * @description Story 52-5: the guest sample record in local storage. A valid record reads back; a record that does not
 *   parse, has a bad rating, or names an account reads as absent; an earlier day's record still reads as done.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GUEST_SAMPLE_KEY, readGuestSample, writeGuestSample } from "../guestSampleStorage";

describe("guestSampleStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reads nothing when no sample is saved", () => {
    expect(readGuestSample()).toBeNull();
  });

  it("writes and reads back one record", () => {
    writeGuestSample({ word: "茶", rating: "good", doneAt: "2026-12-28T10:00:00.000Z" });
    expect(readGuestSample()).toEqual({
      word: "茶",
      rating: "good",
      doneAt: "2026-12-28T10:00:00.000Z",
    });
    expect(JSON.parse(localStorage.getItem(GUEST_SAMPLE_KEY) ?? "null")).toMatchObject({
      word: "茶",
    });
  });

  it("keeps a null rating from a skipped card", () => {
    writeGuestSample({ word: "茶", rating: null, doneAt: "2026-12-28T10:00:00.000Z" });
    expect(readGuestSample()?.rating).toBeNull();
  });

  it("still reads a record from an earlier day as done", () => {
    writeGuestSample({ word: "茶", rating: "again", doneAt: "2026-01-02T08:00:00.000Z" });
    expect(readGuestSample()).not.toBeNull();
  });

  it("ignores a record marked for another account", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({
        word: "茶",
        rating: "good",
        doneAt: "2026-12-28T10:00:00.000Z",
        userId: "u-1",
      }),
    );
    expect(readGuestSample()).toBeNull();
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a non-object", "42"],
    ["a missing word", JSON.stringify({ rating: null, doneAt: "2026-12-28T10:00:00.000Z" })],
    ["an unknown rating", JSON.stringify({ word: "茶", rating: "meh", doneAt: "x" })],
  ])("reads %s as absent", (_label, stored) => {
    localStorage.setItem(GUEST_SAMPLE_KEY, stored);
    expect(readGuestSample()).toBeNull();
  });

  it("degrades to no record when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readGuestSample()).toBeNull();
  });

  it("does not throw when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() =>
      writeGuestSample({ word: "茶", rating: null, doneAt: "2026-12-28T10:00:00.000Z" }),
    ).not.toThrow();
  });
});
