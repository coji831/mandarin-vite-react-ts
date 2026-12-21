/**
 * @file apps/backend/src/modules/assistant/repositories/__tests__/LearnerContextRepository.test.ts
 * @description Row delegation, mapping and error wrapping for the learner-context sources (Epic 43 / Story 43-04).
 *   Both reads are injected: the SRS rows from a study-row reader and the ActivityEvent counts from an activity
 *   counter, so no database is touched and no `srsCardState` or `activityEvent` query is made here. The scope
 *   source is the documented empty `PhaseScope`.
 */
import { describe, expect, it, vi } from "vitest";
import { ACTIVITY_EVENT_TYPES } from "@mandarin/shared-types";
import { LearnerContextRepository } from "../LearnerContextRepository.js";

function srsReaderMock() {
  return { findLearnerSrsRows: vi.fn() };
}

function activityCounterMock() {
  return { countEventsByType: vi.fn() };
}

describe("LearnerContextRepository (Story 43-04)", () => {
  it("delegates the learner's SRS rows to the injected reader scoped to the user", async () => {
    const srs = srsReaderMock();
    srs.findLearnerSrsRows.mockResolvedValue([{ itemType: "word", itemId: "w-1" }]);

    const rows = await new LearnerContextRepository(srs, activityCounterMock()).listStudyRows(
      "user-1",
    );

    expect(srs.findLearnerSrsRows).toHaveBeenCalledWith("user-1");
    expect(rows).toEqual([{ itemType: "word", itemId: "w-1" }]);
  });

  it("wraps a study-row read failure with a Failed to ... message", async () => {
    const srs = srsReaderMock();
    srs.findLearnerSrsRows.mockRejectedValue(new Error("db down"));

    await expect(
      new LearnerContextRepository(srs, activityCounterMock()).listStudyRows("user-1"),
    ).rejects.toThrow("Failed to load learner study rows");
  });

  it("asks the activity counter for taxonomy members and maps groups to counts", async () => {
    const activity = activityCounterMock();
    activity.countEventsByType.mockResolvedValue([
      { type: "conversation_turn", count: 4 },
      { type: "quiz_completed", count: 1 },
    ]);

    const counts = await new LearnerContextRepository(srsReaderMock(), activity).countEventsByType(
      "user-1",
    );

    expect(activity.countEventsByType).toHaveBeenCalledWith("user-1", ACTIVITY_EVENT_TYPES);
    expect(counts).toEqual({ conversation_turn: 4, quiz_completed: 1 });
  });

  it("drops a group whose type is not a taxonomy member", async () => {
    const activity = activityCounterMock();
    activity.countEventsByType.mockResolvedValue([{ type: "not_a_member", count: 9 }]);

    expect(
      await new LearnerContextRepository(srsReaderMock(), activity).countEventsByType("user-1"),
    ).toEqual({});
  });

  it("returns an empty count map for a learner with no activity events", async () => {
    const activity = activityCounterMock();
    activity.countEventsByType.mockResolvedValue([]);

    expect(
      await new LearnerContextRepository(srsReaderMock(), activity).countEventsByType("user-1"),
    ).toEqual({});
  });

  it("wraps an activity count failure with a Failed to ... message", async () => {
    const activity = activityCounterMock();
    activity.countEventsByType.mockRejectedValue(new Error("db down"));

    await expect(
      new LearnerContextRepository(srsReaderMock(), activity).countEventsByType("user-1"),
    ).rejects.toThrow("Failed to count learner activity events");
  });

  it("returns the empty PhaseScope until a learner-to-phase mapping exists", async () => {
    expect(
      await new LearnerContextRepository(srsReaderMock(), activityCounterMock()).getScope("user-1"),
    ).toEqual({});
  });
});
