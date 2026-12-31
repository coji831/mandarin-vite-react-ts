/**
 * @file stores/__tests__/readLevelStore.test.ts
 * @description The read list's level, remembered on the device (Epic 54 / Story 54-2): it
 * starts at HSK 1, ignores values that are not HSK levels, and drops a stored value that is
 * not one on load.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { READ_LEVEL_STORAGE_KEY, useReadLevelStore } from "../readLevelStore";

describe("useReadLevelStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useReadLevelStore.setState({ level: 1, chosen: false });
  });

  it("starts at HSK 1", () => {
    expect(useReadLevelStore.getState().level).toBe(1);
  });

  it("starts with no level chosen, so the HSK goal can set the default", () => {
    expect(useReadLevelStore.getState().chosen).toBe(false);
  });

  it("marks a level as chosen when the learner picks one", () => {
    useReadLevelStore.getState().setLevel(2);
    expect(useReadLevelStore.getState().chosen).toBe(true);
  });

  it("remembers a chosen level on the device", () => {
    useReadLevelStore.getState().setLevel(4);

    expect(useReadLevelStore.getState().level).toBe(4);
    expect(JSON.parse(localStorage.getItem(READ_LEVEL_STORAGE_KEY) ?? "{}").state.level).toBe(4);
  });

  it("ignores a value that is not an HSK level", () => {
    useReadLevelStore.getState().setLevel(4);
    useReadLevelStore.getState().setLevel(9);

    expect(useReadLevelStore.getState().level).toBe(4);
  });

  it("restores a stored level on load", async () => {
    localStorage.setItem(
      READ_LEVEL_STORAGE_KEY,
      JSON.stringify({ state: { level: 3 }, version: 0 }),
    );

    await useReadLevelStore.persist.rehydrate();

    expect(useReadLevelStore.getState().level).toBe(3);
  });

  it("treats a stored level saved before the flag existed as chosen", async () => {
    localStorage.setItem(
      READ_LEVEL_STORAGE_KEY,
      JSON.stringify({ state: { level: 5 }, version: 0 }),
    );

    await useReadLevelStore.persist.rehydrate();

    expect(useReadLevelStore.getState().chosen).toBe(true);
  });

  it("falls back to HSK 1 when the stored level is not an HSK level", async () => {
    localStorage.setItem(
      READ_LEVEL_STORAGE_KEY,
      JSON.stringify({ state: { level: 42 }, version: 0 }),
    );

    await useReadLevelStore.persist.rehydrate();

    expect(useReadLevelStore.getState().level).toBe(1);
  });
});
