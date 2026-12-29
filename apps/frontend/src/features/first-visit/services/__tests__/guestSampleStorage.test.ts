/**
 * @file features/first-visit/services/__tests__/guestSampleStorage.test.ts
 * @description Story 52-5 and 52-6: the guest sample record in local storage. A valid record reads back; a record that does
 *   not parse, has a bad rating, or names an account reads as absent to the guest; an earlier day's record still reads as
 *   done. The carry step reads the record with its user id, marks an unmarked record once, and clears it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GUEST_SAMPLE_KEY,
  clearGuestSample,
  markGuestSample,
  readGuestSample,
  readStoredGuestSample,
  writeGuestSample,
} from "../guestSampleStorage";

const DONE_AT = "2026-12-28T10:00:00.000Z";

describe("guestSampleStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reads nothing when no sample is saved", () => {
    expect(readGuestSample()).toBeNull();
  });

  it("writes and reads back one record", () => {
    writeGuestSample({ word: "茶", rating: "good", doneAt: DONE_AT });
    expect(readGuestSample()).toEqual({
      word: "茶",
      rating: "good",
      doneAt: DONE_AT,
    });
    expect(JSON.parse(localStorage.getItem(GUEST_SAMPLE_KEY) ?? "null")).toMatchObject({
      word: "茶",
    });
  });

  it("keeps a null rating from a skipped card", () => {
    writeGuestSample({ word: "茶", rating: null, doneAt: DONE_AT });
    expect(readGuestSample()?.rating).toBeNull();
  });

  it("still reads a record from an earlier day as done", () => {
    writeGuestSample({ word: "茶", rating: "again", doneAt: "2026-01-02T08:00:00.000Z" });
    expect(readGuestSample()).not.toBeNull();
  });

  it("ignores a record marked for another account", () => {
    localStorage.setItem(
      GUEST_SAMPLE_KEY,
      JSON.stringify({ word: "茶", rating: "good", doneAt: DONE_AT, userId: "u-1" }),
    );
    expect(readGuestSample()).toBeNull();
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a non-object", "42"],
    ["a missing word", JSON.stringify({ rating: null, doneAt: DONE_AT })],
    ["an unknown rating", JSON.stringify({ word: "茶", rating: "meh", doneAt: "x" })],
  ])("reads %s as absent", (_label, stored) => {
    localStorage.setItem(GUEST_SAMPLE_KEY, stored);
    expect(readGuestSample()).toBeNull();
    expect(readStoredGuestSample()).toBeNull();
  });

  it("degrades to no record when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readGuestSample()).toBeNull();
    expect(readStoredGuestSample()).toBeNull();
  });

  it("does not throw when storage is full", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => writeGuestSample({ word: "茶", rating: null, doneAt: DONE_AT })).not.toThrow();
  });

  describe("carry step (Story 52-6)", () => {
    it("reads the stored record with its user id", () => {
      localStorage.setItem(
        GUEST_SAMPLE_KEY,
        JSON.stringify({ word: "茶", rating: "good", doneAt: DONE_AT, userId: "u-1" }),
      );
      expect(readStoredGuestSample()).toEqual({
        word: "茶",
        rating: "good",
        doneAt: DONE_AT,
        userId: "u-1",
      });
    });

    it("marks an unmarked record with the account id", () => {
      writeGuestSample({ word: "茶", rating: "good", doneAt: DONE_AT });
      markGuestSample("u-1");
      expect(readStoredGuestSample()?.userId).toBe("u-1");
    });

    it("leaves a record marked for another account alone", () => {
      localStorage.setItem(
        GUEST_SAMPLE_KEY,
        JSON.stringify({ word: "茶", rating: "good", doneAt: DONE_AT, userId: "u-2" }),
      );
      markGuestSample("u-1");
      expect(readStoredGuestSample()?.userId).toBe("u-2");
    });

    it("marks nothing when no record is saved", () => {
      markGuestSample("u-1");
      expect(localStorage.getItem(GUEST_SAMPLE_KEY)).toBeNull();
    });

    it("clears the record", () => {
      writeGuestSample({ word: "茶", rating: "good", doneAt: DONE_AT });
      clearGuestSample();
      expect(readStoredGuestSample()).toBeNull();
    });
  });
});
