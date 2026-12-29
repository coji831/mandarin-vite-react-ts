/**
 * @file apps/backend/src/modules/preferences/services/__tests__/FirstRunPreferenceService.test.ts
 * @description Epic 52 / Story 52-2: the skipped-step reads and writes, the standard HSK track on a start skip, and the
 *   rule that a track the account already has is never replaced. The store, track reader and goal router are fakes.
 */
import { describe, it, expect, vi } from "vitest";
import { FirstRunPreferenceService } from "../FirstRunPreferenceService.js";
import { SKIP_TRACK_ANSWERS, type FirstRunStore } from "../../types/first-run-preference.js";

const SKIPPED_AT = new Date("2026-12-28T10:00:00.000Z");

function storeOf(start: Date | null, toneCheck: Date | null): FirstRunStore {
  return {
    find: vi.fn().mockResolvedValue({ startSkippedAt: start, toneCheckSkippedAt: toneCheck }),
    setSkip: vi.fn().mockResolvedValue(undefined),
  };
}

function trackOf(track: string | null) {
  return { getTrack: vi.fn().mockResolvedValue(track) };
}

function goalRouterFake() {
  return { decideForUser: vi.fn().mockResolvedValue({ track: "standard_hsk" }) };
}

describe("FirstRunPreferenceService.get", () => {
  it.each([
    [null, null, { startSkipped: false, toneCheckSkipped: false }],
    [SKIPPED_AT, null, { startSkipped: true, toneCheckSkipped: false }],
    [null, SKIPPED_AT, { startSkipped: false, toneCheckSkipped: true }],
    [SKIPPED_AT, SKIPPED_AT, { startSkipped: true, toneCheckSkipped: true }],
  ])("reads start %s and tone %s as %j", async (start, tone, expected) => {
    const service = new FirstRunPreferenceService(
      storeOf(start, tone),
      trackOf(null),
      goalRouterFake(),
    );
    expect(await service.get("u1")).toEqual(expected);
  });

  it("rejects an empty user id before the store is touched", async () => {
    const store = storeOf(null, null);
    const service = new FirstRunPreferenceService(store, trackOf(null), goalRouterFake());
    await expect(service.get("")).rejects.toThrow(
      "Failed to access first-run preference: userId is required",
    );
    expect(store.find).not.toHaveBeenCalled();
  });
});

describe("FirstRunPreferenceService.set", () => {
  it("a start skip on an account with no track records the skip and sets the standard HSK track", async () => {
    const store = storeOf(null, null);
    const track = trackOf(null);
    const goalRouter = goalRouterFake();
    const service = new FirstRunPreferenceService(store, track, goalRouter);

    await service.set("u1", { step: "start", skipped: true });

    expect(goalRouter.decideForUser).toHaveBeenCalledTimes(1);
    expect(goalRouter.decideForUser).toHaveBeenCalledWith("u1", SKIP_TRACK_ANSWERS);
    expect(SKIP_TRACK_ANSWERS).toEqual({
      objective: "not_sure",
      horizon: "open",
      handwriting: "some",
    });
    expect(store.setSkip).toHaveBeenCalledWith("u1", "start", expect.any(Date));
  });

  it("a start skip never replaces a track the account already has", async () => {
    const store = storeOf(null, null);
    const goalRouter = goalRouterFake();
    const service = new FirstRunPreferenceService(store, trackOf("fast_casual"), goalRouter);

    await service.set("u1", { step: "start", skipped: true });

    expect(goalRouter.decideForUser).not.toHaveBeenCalled();
    expect(store.setSkip).toHaveBeenCalledWith("u1", "start", expect.any(Date));
  });

  it("a tone-check skip records the skip and does not touch the track", async () => {
    const store = storeOf(null, null);
    const track = trackOf(null);
    const goalRouter = goalRouterFake();
    const service = new FirstRunPreferenceService(store, track, goalRouter);

    await service.set("u1", { step: "toneCheck", skipped: true });

    expect(track.getTrack).not.toHaveBeenCalled();
    expect(goalRouter.decideForUser).not.toHaveBeenCalled();
    expect(store.setSkip).toHaveBeenCalledWith("u1", "toneCheck", expect.any(Date));
  });

  it.each([
    ["start", false],
    ["toneCheck", false],
  ] as const)("clearing %s writes null and never sets a track", async (step, skipped) => {
    const store = storeOf(SKIPPED_AT, SKIPPED_AT);
    const goalRouter = goalRouterFake();
    const service = new FirstRunPreferenceService(store, trackOf(null), goalRouter);

    await service.set("u1", { step, skipped });

    expect(store.setSkip).toHaveBeenCalledWith("u1", step, null);
    expect(goalRouter.decideForUser).not.toHaveBeenCalled();
  });

  it("returns the state as stored after the write", async () => {
    const store = storeOf(null, null);
    const service = new FirstRunPreferenceService(store, trackOf("standard_hsk"), goalRouterFake());
    vi.mocked(store.find).mockResolvedValueOnce({
      startSkippedAt: SKIPPED_AT,
      toneCheckSkippedAt: null,
    });

    expect(await service.set("u1", { step: "start", skipped: true })).toEqual({
      startSkipped: true,
      toneCheckSkipped: false,
    });
  });

  it("propagates a goal-router failure so the caller reports it and no flag is written", async () => {
    const store = storeOf(null, null);
    const goalRouter = { decideForUser: vi.fn().mockRejectedValue(new Error("db down")) };
    const service = new FirstRunPreferenceService(store, trackOf(null), goalRouter);

    await expect(service.set("u1", { step: "start", skipped: true })).rejects.toThrow("db down");
    expect(store.setSkip).not.toHaveBeenCalled();
  });

  it("rejects an empty user id before any write", async () => {
    const store = storeOf(null, null);
    const goalRouter = goalRouterFake();
    const service = new FirstRunPreferenceService(store, trackOf(null), goalRouter);

    await expect(service.set("", { step: "start", skipped: true })).rejects.toThrow(
      "Failed to access first-run preference: userId is required",
    );
    expect(goalRouter.decideForUser).not.toHaveBeenCalled();
    expect(store.setSkip).not.toHaveBeenCalled();
  });
});

describe("FirstRunPreferenceService.set: listening practice (Epic 53 / Story 53-1)", () => {
  function activityFake() {
    return { record: vi.fn() };
  }

  it("a finished listening practice records listening_practice_completed", async () => {
    const store = storeOf(null, null);
    const activity = activityFake();
    const service = new FirstRunPreferenceService(
      store,
      trackOf("standard_hsk"),
      goalRouterFake(),
      activity,
    );

    await service.set("u1", { step: "toneCheck", skipped: false });

    expect(activity.record).toHaveBeenCalledWith("u1", {
      type: "listening_practice_completed",
      payload: {},
    });
  });

  it("a skipped listening practice records no activity", async () => {
    const activity = activityFake();
    const service = new FirstRunPreferenceService(
      storeOf(null, null),
      trackOf("standard_hsk"),
      goalRouterFake(),
      activity,
    );

    await service.set("u1", { step: "toneCheck", skipped: true });

    expect(activity.record).not.toHaveBeenCalled();
  });

  it("a start step records no listening activity", async () => {
    const activity = activityFake();
    const service = new FirstRunPreferenceService(
      storeOf(null, null),
      trackOf("standard_hsk"),
      goalRouterFake(),
      activity,
    );

    await service.set("u1", { step: "start", skipped: false });

    expect(activity.record).not.toHaveBeenCalled();
  });
});
