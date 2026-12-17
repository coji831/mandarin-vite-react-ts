/**
 * @file apps/backend/src/modules/goal-router/services/__tests__/GoalRouterService.test.ts
 * @description Unit tests for `GoalRouterService` (Epic 30 / Story 30-3):
 *   validation, server-side recomputation, the syllabus rule, "not sure", the
 *   exact `setTrack` call contract and the response mapping.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { GoalRouterService } from "../GoalRouterService.js";
import { GoalAnswersValidationError } from "../../types/index.js";
import type { LearnerTrackService } from "../../../progression/index.js";

describe("GoalRouterService (Epic 30 / Story 30-3)", () => {
  let learnerTrackService: { setTrack: ReturnType<typeof vi.fn> };
  let activityService: { record: ReturnType<typeof vi.fn> };
  let service: GoalRouterService;

  beforeEach(() => {
    learnerTrackService = {
      setTrack: vi
        .fn()
        .mockResolvedValue({ changed: true, track: "standard_hsk", previousTrack: null }),
    };
    activityService = { record: vi.fn() };
    service = new GoalRouterService(learnerTrackService as never, activityService as never);
  });

  async function captureError(promise: Promise<unknown>): Promise<unknown> {
    return promise.then(
      () => {
        throw new Error("expected rejection");
      },
      (error: unknown) => error,
    );
  }

  it("recomputes certification → standard_hsk, defaults syllabus to 2025 and maps the response", async () => {
    learnerTrackService.setTrack.mockResolvedValue({
      changed: true,
      track: "standard_hsk",
      previousTrack: null,
    });

    const result = await service.decideForUser("user-1", {
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "some",
    });

    expect(result).toEqual({
      track: "standard_hsk",
      previousTrack: null,
      changed: true,
      weeklyStudyHours: 5,
      syllabusPreference: "2025",
      goalObjective: "certification",
      historyEntryCreated: true,
    });
    expect(learnerTrackService.setTrack).toHaveBeenCalledTimes(1);
    expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
      "user-1",
      "standard_hsk",
      "goal_router",
      {
        weeklyStudyHours: 5,
        syllabusPreference: "2025",
        goalObjective: "certification",
        goalHorizon: "3_to_6m",
        handwritingTolerance: "some",
      },
    );
  });

  it("passes an explicit 2025 syllabus through for certification", async () => {
    await service.decideForUser("user-1", {
      objective: "certification",
      horizon: "within_3m",
      handwriting: "avoid",
      syllabusPreference: "2025",
    });

    expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
      "user-1",
      "standard_hsk",
      "goal_router",
      expect.objectContaining({ syllabusPreference: "2025", weeklyStudyHours: 7 }),
    );
  });

  it("writes goalObjective 'not_sure' with standard_hsk and a null syllabus", async () => {
    await service.decideForUser("user-1", {
      objective: "not_sure",
      horizon: "open",
      handwriting: "some",
    });

    expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
      "user-1",
      "standard_hsk",
      "goal_router",
      {
        weeklyStudyHours: 2,
        syllabusPreference: null,
        goalObjective: "not_sure",
        goalHorizon: "open",
        handwritingTolerance: "some",
      },
    );
  });

  it.each([
    ["everyday", "within_3m", "avoid", "fast_casual", 7],
    ["everyday", "open", "avoid", "fast_casual", 2],
    ["everyday", "3_to_6m", "some", "fast_casual", 5],
    ["everyday", "6_to_12m", "some", "standard_hsk", 3],
    ["everyday", "open", "some", "standard_hsk", 2],
    ["everyday", "within_3m", "want", "standard_hsk", 7],
  ])(
    "recomputes %s/%s/%s → %s with %i hours",
    async (objective, horizon, handwriting, expectedTrack, expectedHours) => {
      const result = await service.decideForUser("user-1", { objective, horizon, handwriting });

      expect(result.track).toBe(expectedTrack);
      expect(result.weeklyStudyHours).toBe(expectedHours);
      expect(result.syllabusPreference).toBeNull();
      expect(result.goalObjective).toBe("everyday");
      expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
        "user-1",
        expectedTrack,
        "goal_router",
        expect.objectContaining({
          weeklyStudyHours: expectedHours,
          syllabusPreference: null,
          goalObjective: "everyday",
          goalHorizon: horizon,
          handwritingTolerance: handwriting,
        }),
      );
    },
  );

  it("never trusts a client-provided track or derived fields", async () => {
    await service.decideForUser("user-1", {
      objective: "certification",
      horizon: "open",
      handwriting: "avoid",
      track: "fast_casual",
      weeklyStudyHours: 99,
      goalObjective: "everyday",
      syllabusPreference: "2025",
    });

    expect(learnerTrackService.setTrack).toHaveBeenCalledWith(
      "user-1",
      "standard_hsk",
      "goal_router",
      {
        weeklyStudyHours: 2,
        syllabusPreference: "2025",
        goalObjective: "certification",
        goalHorizon: "open",
        handwritingTolerance: "avoid",
      },
    );
  });

  it("maps a same-track re-run to changed:false and historyEntryCreated:false", async () => {
    learnerTrackService.setTrack.mockResolvedValue({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });

    const result = await service.decideForUser("user-1", {
      objective: "not_sure",
      horizon: "6_to_12m",
      handwriting: "want",
    });

    expect(result).toEqual({
      track: "standard_hsk",
      previousTrack: "standard_hsk",
      changed: false,
      weeklyStudyHours: 3,
      syllabusPreference: null,
      goalObjective: "not_sure",
      historyEntryCreated: false,
    });
  });

  it("maps a switch from fast_casual to standard_hsk with previousTrack", async () => {
    learnerTrackService.setTrack.mockResolvedValue({
      changed: true,
      track: "standard_hsk",
      previousTrack: "fast_casual",
    });

    const result = await service.decideForUser("user-1", {
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
    });

    expect(result.previousTrack).toBe("fast_casual");
    expect(result.changed).toBe(true);
    expect(result.historyEntryCreated).toBe(true);
  });

  it("rejects invalid answers with GoalAnswersValidationError before any write", async () => {
    const cases: Array<[unknown, string]> = [
      [null, "objective"],
      [{ objective: "fluency", horizon: "open", handwriting: "some" }, "objective"],
      [{ objective: "everyday", horizon: "soon", handwriting: "some" }, "horizon"],
      [{ objective: "everyday", horizon: "open", handwriting: "never" }, "handwriting"],
      [
        {
          objective: "certification",
          horizon: "open",
          handwriting: "some",
          syllabusPreference: "2021-draft",
        },
        "syllabusPreference",
      ],
      [
        { objective: "everyday", horizon: "open", handwriting: "some", syllabusPreference: "2025" },
        "syllabusPreference",
      ],
      [
        { objective: "not_sure", horizon: "open", handwriting: "some", syllabusPreference: "2025" },
        "syllabusPreference",
      ],
    ];

    for (const [input, expectedField] of cases) {
      const error = await captureError(service.decideForUser("user-1", input));
      expect(error).toBeInstanceOf(GoalAnswersValidationError);
      expect((error as GoalAnswersValidationError).errors.map((issue) => issue.field)).toContain(
        expectedField,
      );
      expect(learnerTrackService.setTrack).not.toHaveBeenCalled();
    }
    expect(activityService.record).not.toHaveBeenCalled();
  });

  it("propagates an unexpected write failure", async () => {
    learnerTrackService.setTrack.mockRejectedValue(new Error("db down"));

    await expect(
      service.decideForUser("user-1", {
        objective: "everyday",
        horizon: "within_3m",
        handwriting: "avoid",
      }),
    ).rejects.toThrow("db down");

    expect(activityService.record).not.toHaveBeenCalled();
  });

  describe("track_selected activity event (Epic 32 / Story 32-5)", () => {
    it("records track_selected after setTrack resolves with the route payload", async () => {
      let resolveSetTrack!: (value: unknown) => void;
      learnerTrackService.setTrack.mockReturnValue(
        new Promise((resolve) => {
          resolveSetTrack = resolve;
        }),
      );

      const pending = service.decideForUser("user-1", {
        objective: "certification",
        horizon: "3_to_6m",
        handwriting: "some",
      });
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(learnerTrackService.setTrack).toHaveBeenCalledTimes(1);
      expect(activityService.record).not.toHaveBeenCalled();

      resolveSetTrack({ changed: true, track: "standard_hsk", previousTrack: null });
      await pending;

      expect(activityService.record).toHaveBeenCalledTimes(1);
      expect(activityService.record).toHaveBeenCalledWith("user-1", {
        type: "track_selected",
        payload: {
          track: "standard_hsk",
          previousTrack: null,
          changed: true,
          source: "goal_router",
        },
      });
    });

    it("emits previousTrack and changed for a track switch", async () => {
      learnerTrackService.setTrack.mockResolvedValue({
        changed: true,
        track: "standard_hsk",
        previousTrack: "fast_casual",
      });

      await service.decideForUser("user-1", {
        objective: "certification",
        horizon: "within_3m",
        handwriting: "some",
      });

      expect(activityService.record).toHaveBeenCalledWith("user-1", {
        type: "track_selected",
        payload: {
          track: "standard_hsk",
          previousTrack: "fast_casual",
          changed: true,
          source: "goal_router",
        },
      });
    });

    it("emits changed:false on a same-track re-run and has no client timestamp", async () => {
      learnerTrackService.setTrack.mockResolvedValue({
        changed: false,
        track: "standard_hsk",
        previousTrack: "standard_hsk",
      });

      await service.decideForUser("user-1", {
        objective: "not_sure",
        horizon: "6_to_12m",
        handwriting: "want",
      });

      const [, event] = activityService.record.mock.calls[0];
      expect(event).toEqual({
        type: "track_selected",
        payload: {
          track: "standard_hsk",
          previousTrack: "standard_hsk",
          changed: false,
          source: "goal_router",
        },
      });
      expect(event.payload).not.toHaveProperty("createdAt");
      expect(event.payload).not.toHaveProperty("timestamp");
    });

    it("still returns the decision when the activity service throws", async () => {
      activityService.record.mockImplementation(() => {
        throw new Error("activity down");
      });

      const result = await service.decideForUser("user-1", {
        objective: "certification",
        horizon: "3_to_6m",
        handwriting: "some",
      });

      expect(result.track).toBe("standard_hsk");
      expect(activityService.record).toHaveBeenCalledTimes(1);
    });
  });
});
