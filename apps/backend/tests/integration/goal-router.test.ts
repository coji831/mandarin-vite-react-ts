/**
 * @file apps/backend/tests/integration/goal-router.test.ts
 * @description DB-backed proof for Epic 30 / Story 30-3: the goal-router
 *   decision writes through `LearnerTrackService.setTrack` with
 *   `source = "goal_router"` in one transaction (track + goal fields + append-only
 *   history), a same-track re-run updates the goal fields but appends no history
 *   row, a real switch appends a second `goal_router` row, and "not sure" stores
 *   `goalObjective = "not_sure"` with `track = "standard_hsk"`.
 *
 * WRITES ROWS -> opt-in with `RUN_DB_WRITE_TESTS=1`, one synthetic userId,
 * cleaned up in `afterAll`.
 */
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { LearnerTrackService } from "../../src/modules/progression/services/LearnerTrackService.js";
import { GoalRouterService } from "../../src/modules/goal-router/services/GoalRouterService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const USER = "integration-test-epic30-goal-router";

async function resetUser(): Promise<void> {
  await prisma.learnerTrackHistory.deleteMany({ where: { userId: USER } });
  await prisma.phaseGate.deleteMany({ where: { userId: USER } });
}

describe.skipIf(!db.available || !writesAllowed)("goal router (Story 30-3, DB)", () => {
  const service = new GoalRouterService(new LearnerTrackService(), {
    record: () => undefined,
  } as never);

  beforeEach(async () => {
    await resetUser();
  });

  afterAll(async () => {
    await resetUser();
    await disconnectDatabase();
  });

  it("writes track + goal fields and one goal_router history row on a first commit", async () => {
    const result = await service.decideForUser(USER, {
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

    const history = await prisma.learnerTrackHistory.findMany({ where: { userId: USER } });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      track: "standard_hsk",
      previousTrack: null,
      source: "goal_router",
    });

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: USER },
      select: {
        track: true,
        weeklyStudyHours: true,
        syllabusPreference: true,
        goalObjective: true,
        goalHorizon: true,
        handwritingTolerance: true,
      },
    });
    expect(gate).toEqual({
      track: "standard_hsk",
      weeklyStudyHours: 5,
      syllabusPreference: "2025",
      goalObjective: "certification",
      goalHorizon: "3_to_6m",
      handwritingTolerance: "some",
    });
  });

  it("same-track re-run updates goal fields, returns changed:false and appends no history row", async () => {
    await service.decideForUser(USER, {
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "some",
    });

    const second = await service.decideForUser(USER, {
      objective: "not_sure",
      horizon: "open",
      handwriting: "some",
    });

    expect(second).toEqual({
      track: "standard_hsk",
      previousTrack: "standard_hsk",
      changed: false,
      weeklyStudyHours: 2,
      syllabusPreference: null,
      goalObjective: "not_sure",
      historyEntryCreated: false,
    });

    const history = await prisma.learnerTrackHistory.findMany({ where: { userId: USER } });
    expect(history).toHaveLength(1);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: USER },
      select: {
        track: true,
        weeklyStudyHours: true,
        syllabusPreference: true,
        goalObjective: true,
        goalHorizon: true,
        handwritingTolerance: true,
      },
    });
    expect(gate).toEqual({
      track: "standard_hsk",
      weeklyStudyHours: 2,
      syllabusPreference: null,
      goalObjective: "not_sure",
      goalHorizon: "open",
      handwritingTolerance: "some",
    });
  });

  it("a real switch appends a second goal_router history row with previousTrack", async () => {
    await service.decideForUser(USER, {
      objective: "certification",
      horizon: "within_3m",
      handwriting: "some",
    });

    const switched = await service.decideForUser(USER, {
      objective: "everyday",
      horizon: "within_3m",
      handwriting: "avoid",
    });

    expect(switched).toEqual({
      track: "fast_casual",
      previousTrack: "standard_hsk",
      changed: true,
      weeklyStudyHours: 7,
      syllabusPreference: null,
      goalObjective: "everyday",
      historyEntryCreated: true,
    });

    const history = await prisma.learnerTrackHistory.findMany({
      where: { userId: USER },
      orderBy: { createdAt: "asc" },
    });
    expect(history.map((row) => [row.previousTrack, row.track, row.source])).toEqual([
      [null, "standard_hsk", "goal_router"],
      ["standard_hsk", "fast_casual", "goal_router"],
    ]);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: USER },
      select: {
        track: true,
        weeklyStudyHours: true,
        syllabusPreference: true,
        goalObjective: true,
        goalHorizon: true,
        handwritingTolerance: true,
      },
    });
    expect(gate).toEqual({
      track: "fast_casual",
      weeklyStudyHours: 7,
      syllabusPreference: null,
      goalObjective: "everyday",
      goalHorizon: "within_3m",
      handwritingTolerance: "avoid",
    });
  });

  it("'not sure' writes goalObjective not_sure with standard_hsk and null syllabus", async () => {
    const result = await service.decideForUser(USER, {
      objective: "not_sure",
      horizon: "6_to_12m",
      handwriting: "want",
    });

    expect(result.track).toBe("standard_hsk");
    expect(result.goalObjective).toBe("not_sure");
    expect(result.syllabusPreference).toBeNull();
    expect(result.weeklyStudyHours).toBe(3);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: USER },
      select: { track: true, goalObjective: true, syllabusPreference: true },
    });
    expect(gate).toEqual({
      track: "standard_hsk",
      goalObjective: "not_sure",
      syllabusPreference: null,
    });
  });
});
