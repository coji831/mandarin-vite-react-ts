// @vitest-environment node
/**
 * @file features/today/utils/__tests__/todayNote.test.ts
 * @description Story 52-7: the skipped-step note chooser. Carry failed takes the slot; then the focus note (start
 *   skipped); then the listening note (tone check skipped); one note at a time; nothing without a recorded skip.
 */
import { describe, expect, it } from "vitest";
import { resolveTodayNote } from "../todayNote";

const NONE = { startSkipped: false, toneCheckSkipped: false };

describe("resolveTodayNote", () => {
  it("shows the focus note after the start question was skipped", () => {
    expect(
      resolveTodayNote({
        carryFailed: false,
        firstRun: { startSkipped: true, toneCheckSkipped: false },
      }),
    ).toBe("focus");
  });

  it("shows the listening note after the tone step was skipped", () => {
    expect(
      resolveTodayNote({
        carryFailed: false,
        firstRun: { startSkipped: false, toneCheckSkipped: true },
      }),
    ).toBe("listening");
  });

  it("shows one note at a time: the focus note wins over the listening note", () => {
    expect(
      resolveTodayNote({
        carryFailed: false,
        firstRun: { startSkipped: true, toneCheckSkipped: true },
      }),
    ).toBe("focus");
  });

  it("shows no note for an account with no recorded skip", () => {
    expect(resolveTodayNote({ carryFailed: false, firstRun: NONE })).toBeNull();
  });

  it("shows no note when the skipped steps could not be read", () => {
    expect(resolveTodayNote({ carryFailed: false, firstRun: null })).toBeNull();
  });

  it("gives the slot to the carry-failed notice before any skip note", () => {
    expect(
      resolveTodayNote({
        carryFailed: true,
        firstRun: { startSkipped: true, toneCheckSkipped: true },
      }),
    ).toBeNull();
  });
});
