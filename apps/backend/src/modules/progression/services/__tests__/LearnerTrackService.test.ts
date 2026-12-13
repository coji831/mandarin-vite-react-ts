/**
 * @file apps/backend/src/modules/progression/services/__tests__/LearnerTrackService.test.ts
 * @description Epic 27 / Story 27-3 — the track's closed set, its append-only
 * history and the "null means not chosen" rule. The transactional write itself is
 * proven by the opt-in DB test (`tests/integration/learner-track.test.ts`).
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { LearnerTrackService } from "../LearnerTrackService.js";

describe("LearnerTrackService (Epic 27 / Story 27-3)", () => {
  let repository: {
    findTrack: ReturnType<typeof vi.fn>;
    listHistory: ReturnType<typeof vi.fn>;
    setTrack: ReturnType<typeof vi.fn>;
  };
  let service: LearnerTrackService;

  beforeEach(() => {
    repository = {
      findTrack: vi.fn().mockResolvedValue(null),
      listHistory: vi.fn().mockResolvedValue([]),
      setTrack: vi
        .fn()
        .mockResolvedValue({ changed: true, track: "standard_hsk", previousTrack: null }),
    };
    service = new LearnerTrackService(repository as never);
  });

  it("reads null as 'not chosen', never as a default", async () => {
    await expect(service.getTrack("user123")).resolves.toBeNull();
    expect(repository.findTrack).toHaveBeenCalledWith("user123");
  });

  it("accepts both tracks and defaults the source to manual", async () => {
    await service.setTrack("user123", "fast_casual");
    expect(repository.setTrack).toHaveBeenCalledWith("user123", "fast_casual", "manual");

    await service.setTrack("user123", "standard_hsk", "goal_router");
    expect(repository.setTrack).toHaveBeenLastCalledWith("user123", "standard_hsk", "goal_router");
  });

  it("rejects a fifth track before any write", async () => {
    await expect(service.setTrack("user123", "casual")).rejects.toThrow(/track must be one of/);
    expect(repository.setTrack).not.toHaveBeenCalled();
  });

  it("rejects an unknown source before any write", async () => {
    await expect(service.setTrack("user123", "standard_hsk", "vibes")).rejects.toThrow(
      /source must be one of/,
    );
    expect(repository.setTrack).not.toHaveBeenCalled();
  });

  it("passes a same-value set through as changed:false without inventing a switch", async () => {
    repository.setTrack.mockResolvedValue({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });

    await expect(service.setTrack("user123", "standard_hsk")).resolves.toEqual({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });
  });

  it("returns the history oldest-first from the repository", async () => {
    repository.listHistory.mockResolvedValue([{ id: "h1" }, { id: "h2" }] as never);

    await expect(service.getHistory("user123")).resolves.toEqual([{ id: "h1" }, { id: "h2" }]);
  });

  it("exposes no mutating method on the history beyond the single setTrack write path", async () => {
    const { LearnerTrackRepository } = await import("../../repositories/LearnerTrackRepository.js");
    const surface = Object.getOwnPropertyNames(LearnerTrackRepository.prototype).filter(
      (name) => name !== "constructor",
    );

    expect(surface.sort()).toEqual(["findTrack", "listHistory", "setTrack"]);
  });
});
