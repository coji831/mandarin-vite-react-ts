/**
 * @file apps/backend/tests/integration/learner-track.test.ts
 * @description DB-backed proof for Epic 27 / Story 27-3: the track is null until
 * chosen, a same-value set appends nothing, and a real switch appends exactly one
 * history row in the same transaction as the column update.
 *
 * WRITES ROWS -> opt-in with `RUN_DB_WRITE_TESTS=1`, one synthetic userId,
 * cleaned up in `afterAll`.
 */
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { LearnerTrackService } from "../../src/modules/progression/services/LearnerTrackService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();
const writesAllowed = process.env.RUN_DB_WRITE_TESTS === "1";
const USER = "integration-test-epic27-track";

describe.skipIf(!db.available || !writesAllowed)("learner track (Story 27-3, DB)", () => {
  const service = new LearnerTrackService();

  afterAll(async () => {
    await prisma.learnerTrackHistory.deleteMany({ where: { userId: USER } });
    await prisma.phaseGate.deleteMany({ where: { userId: USER } });
    await disconnectDatabase();
  });

  it("starts at null, appends one row per real switch, and no-ops a repeat", async () => {
    await prisma.learnerTrackHistory.deleteMany({ where: { userId: USER } });
    await prisma.phaseGate.deleteMany({ where: { userId: USER } });

    await expect(service.getTrack(USER)).resolves.toBeNull();

    await expect(service.setTrack(USER, "standard_hsk", "goal_router")).resolves.toEqual({
      changed: true,
      track: "standard_hsk",
      previousTrack: null,
    });

    await expect(service.setTrack(USER, "standard_hsk", "manual")).resolves.toEqual({
      changed: false,
      track: "standard_hsk",
      previousTrack: "standard_hsk",
    });

    await expect(service.setTrack(USER, "fast_casual", "manual")).resolves.toEqual({
      changed: true,
      track: "fast_casual",
      previousTrack: "standard_hsk",
    });

    const history = await service.getHistory(USER);
    expect(history).toHaveLength(2);
    expect(history.map((row) => [row.previousTrack, row.track, row.source])).toEqual([
      [null, "standard_hsk", "goal_router"],
      ["standard_hsk", "fast_casual", "manual"],
    ]);

    const gate = await prisma.phaseGate.findUnique({
      where: { userId: USER },
      select: { track: true, currentPhase: true },
    });
    expect(gate).toEqual({ track: "fast_casual", currentPhase: 1 });
  });
});
