/**
 * @file apps/backend/src/modules/progression/repositories/__tests__/LearnerTrackRepository.test.ts
 * @description Unit tests for the goal-profile branch of
 *   `LearnerTrackRepository.setTrack` (Epic 30 / Story 30-3): the goal fields
 *   join the single transaction, a same-track re-run still upserts the goal
 *   fields but appends no history row, and only the explicit profile fields are
 *   written (never `track` from the profile).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  findUnique: vi.fn(),
  upsert: vi.fn(),
  historyCreate: vi.fn(),
}));

vi.mock("../../../../shared/infrastructure/database/client.js", () => ({
  prisma: {
    $transaction: (callback: (tx: unknown) => Promise<unknown>) => mocks.transaction(callback),
  },
}));

import { LearnerTrackRepository, type GoalProfile } from "../LearnerTrackRepository.js";

const tx = {
  phaseGate: { findUnique: mocks.findUnique, upsert: mocks.upsert },
  learnerTrackHistory: { create: mocks.historyCreate },
};

const PROFILE: GoalProfile = {
  weeklyStudyHours: 5,
  syllabusPreference: "2025",
  goalObjective: "certification",
  goalHorizon: "3_to_6m",
  handwritingTolerance: "some",
};

describe("LearnerTrackRepository.setTrack goal profile (Story 30-3)", () => {
  const repository = new LearnerTrackRepository();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );
    mocks.upsert.mockResolvedValue({});
    mocks.historyCreate.mockResolvedValue({});
  });

  it("writes track + goal fields and one history row on a first choice", async () => {
    mocks.findUnique.mockResolvedValue(null);

    const result = await repository.setTrack("user-1", "standard_hsk", "goal_router", PROFILE);

    expect(result).toEqual({ changed: true, track: "standard_hsk", previousTrack: null });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      update: { track: "standard_hsk", ...PROFILE },
      create: { userId: "user-1", track: "standard_hsk", ...PROFILE },
    });
    expect(mocks.historyCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        track: "standard_hsk",
        previousTrack: null,
        source: "goal_router",
      },
    });
  });

  it("upserts the goal fields but appends no history row on a same-track re-run", async () => {
    mocks.findUnique.mockResolvedValue({ track: "standard_hsk" });

    const result = await repository.setTrack("user-1", "standard_hsk", "goal_router", PROFILE);

    expect(result).toEqual({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      update: PROFILE,
      create: { userId: "user-1", track: "standard_hsk", ...PROFILE },
    });
    expect(mocks.historyCreate).not.toHaveBeenCalled();
  });

  it("never lets a goal profile override the track field", async () => {
    mocks.findUnique.mockResolvedValue({ track: "standard_hsk" });
    const profileWithTrack = { ...PROFILE, track: "fast_casual" };

    await repository.setTrack("user-1", "standard_hsk", "goal_router", profileWithTrack);

    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      update: PROFILE,
      create: { userId: "user-1", track: "standard_hsk", ...PROFILE },
    });
    expect(mocks.historyCreate).not.toHaveBeenCalled();
  });

  it("leaves the legacy 3-arg path unchanged (same track → no upsert, no history)", async () => {
    mocks.findUnique.mockResolvedValue({ track: "standard_hsk" });

    const result = await repository.setTrack("user-1", "standard_hsk", "manual");

    expect(result).toEqual({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });
    expect(mocks.upsert).not.toHaveBeenCalled();
    expect(mocks.historyCreate).not.toHaveBeenCalled();
  });

  it("writes only track and history when no goal profile is supplied", async () => {
    mocks.findUnique.mockResolvedValue({ track: "standard_hsk" });

    const result = await repository.setTrack("user-1", "fast_casual", "manual");

    expect(result).toEqual({
      changed: true,
      track: "fast_casual",
      previousTrack: "standard_hsk",
    });
    expect(mocks.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      update: { track: "fast_casual" },
      create: { userId: "user-1", track: "fast_casual" },
    });
    expect(mocks.historyCreate).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        track: "fast_casual",
        previousTrack: "standard_hsk",
        source: "manual",
      },
    });
  });
});
