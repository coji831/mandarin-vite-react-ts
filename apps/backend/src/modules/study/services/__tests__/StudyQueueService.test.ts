/**
 * @file apps/backend/src/modules/study/services/__tests__/StudyQueueService.test.ts
 * @description Unit tests for `StudyQueueService` (Epic 35 / Story 35-5):
 *   registered profile loading, guest short-circuit (no repository read) and
 *   composer delegation.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { StudyQueueService } from "../StudyQueueService.js";
import type { StudyQueueResponse } from "@mandarin/shared-types";

const EMPTY_RESPONSE: StudyQueueResponse = {
  activeTrack: null,
  skillWeights: {
    listening_speaking: { min: 0.4, max: 0.5 },
    reading_recognition: { min: 0.4, max: 0.45 },
    writing: { min: 0.1, max: 0.15 },
  },
  bands: [],
  blocks: [],
  degraded: false,
};

describe("StudyQueueService (Epic 35 / Story 35-5)", () => {
  let repository: { findLearnerProfile: ReturnType<typeof vi.fn> };
  let composer: { compose: ReturnType<typeof vi.fn> };
  let pivotStatus: { isPivotReached: ReturnType<typeof vi.fn> };
  let service: StudyQueueService;

  beforeEach(() => {
    repository = { findLearnerProfile: vi.fn() };
    composer = { compose: vi.fn().mockResolvedValue(EMPTY_RESPONSE) };
    pivotStatus = { isPivotReached: vi.fn().mockResolvedValue(false) };
    service = new StudyQueueService(repository as never, composer as never, pivotStatus as never);
  });

  it("loads the registered learner's profile and passes it to the composer", async () => {
    repository.findLearnerProfile.mockResolvedValue({ track: "standard_hsk", phase1Passed: true });
    const identity = { userId: "user-1" };

    const result = await service.getQueue(identity, 30);

    expect(repository.findLearnerProfile).toHaveBeenCalledWith(identity);
    expect(composer.compose).toHaveBeenCalledWith({
      identity,
      track: "standard_hsk",
      phase1Passed: true,
      limit: 30,
      pivoted: false,
    });
    expect(result).toBe(EMPTY_RESPONSE);
  });

  it("passes a null track through to the composer when no track is chosen", async () => {
    repository.findLearnerProfile.mockResolvedValue({ track: null, phase1Passed: false });
    const identity = { userId: "user-2" };

    await service.getQueue(identity, 20);

    expect(composer.compose).toHaveBeenCalledWith({
      identity,
      track: null,
      phase1Passed: false,
      limit: 20,
      pivoted: false,
    });
  });

  it("short-circuits a guest straight to the composer with no repository read", async () => {
    await service.getQueue(null, 20);

    expect(repository.findLearnerProfile).not.toHaveBeenCalled();
    expect(composer.compose).toHaveBeenCalledWith({
      identity: null,
      track: null,
      phase1Passed: false,
      limit: 20,
      pivoted: false,
    });
  });

  it("propagates repository failures to the controller boundary", async () => {
    repository.findLearnerProfile.mockRejectedValue(new Error("db down"));

    await expect(service.getQueue({ userId: "user-1" }, 20)).rejects.toThrow("db down");
    expect(composer.compose).not.toHaveBeenCalled();
  });

  it("passes pivoted true from the pivot status to the composer (Epic 40 / Story 40-5)", async () => {
    repository.findLearnerProfile.mockResolvedValue({ track: "fast_casual", phase1Passed: true });
    pivotStatus.isPivotReached.mockResolvedValue(true);
    const identity = { userId: "user-3" };

    await service.getQueue(identity, 30);

    expect(pivotStatus.isPivotReached).toHaveBeenCalledWith("user-3");
    expect(composer.compose).toHaveBeenCalledWith(expect.objectContaining({ pivoted: true }));
  });

  it("a guest is never pivoted and the pivot status is not read", async () => {
    await service.getQueue(null, 30);

    expect(pivotStatus.isPivotReached).not.toHaveBeenCalled();
    expect(composer.compose).toHaveBeenCalledWith(expect.objectContaining({ pivoted: false }));
  });
});
