/**
 * @file apps/backend/tests/integration/pivot-learner-state.test.ts
 * @description Real-Postgres integration test for the Epic 47 / Story 47-12 learner-state read
 *   adapter. Seeds two Fast Casual learners on the test database (one adopter with the mastered
 *   threshold of `audio_spoken` words and a preview acknowledgment, one waiting learner) and asserts:
 *   the adapter reports both with the right pivot inputs, the KPI report's pivot tiles return a value
 *   on the seeded fixtures (AC2), and the adapter output carries no PII beyond the user id.
 *
 *   Database selection: the shared Prisma client reads `DATABASE_URL`, which `tests/setup.ts` sets to
 *   `TEST_DATABASE_URL` for integration runs and refuses to run when the two are equal. Every row the
 *   test writes uses a generated id and is deleted in `afterAll`.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, afterAll } from "vitest";
import { GATE_THRESHOLDS } from "../../src/config/gate-thresholds.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { PivotRepository } from "../../src/modules/pivot/repositories/PivotRepository.js";
import { PivotLearnerStateReader } from "../../src/modules/pivot/services/PivotLearnerStateReader.js";
import { TelemetryReadRepository } from "../../src/modules/telemetry/repositories/TelemetryReadRepository.js";
import { KpiReportService } from "../../src/modules/telemetry/services/KpiReportService.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const db = await checkDatabase();

describe.skipIf(!db.available)(
  "Pivot learner-state read adapter (Epic 47 / Story 47-12, real DB)",
  () => {
    const runId = randomUUID();
    const adopterId = `pivot-adopter-${runId}`;
    const waitingId = `pivot-waiting-${runId}`;
    const acknowledgedAt = new Date("2026-12-01T09:00:00.000Z");
    const threshold = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN;

    afterAll(async () => {
      await prisma.srsCardState.deleteMany({ where: { userId: { in: [adopterId, waitingId] } } });
      await prisma.phaseGate.deleteMany({ where: { userId: { in: [adopterId, waitingId] } } });
      await prisma.user.deleteMany({ where: { id: { in: [adopterId, waitingId] } } });
      await disconnectDatabase();
    });

    it("reads the seeded Fast Casual learners with their mastered counts and acknowledgment", async () => {
      await prisma.user.createMany({
        data: [
          {
            id: adopterId,
            email: `${adopterId}@fixture.invalid`,
            passwordHash: "fixture-not-a-credential",
          },
          {
            id: waitingId,
            email: `${waitingId}@fixture.invalid`,
            passwordHash: "fixture-not-a-credential",
          },
        ],
      });
      await prisma.phaseGate.createMany({
        data: [
          { userId: adopterId, track: "fast_casual", pivotPreviewAcknowledgedAt: acknowledgedAt },
          { userId: waitingId, track: "fast_casual", pivotPreviewAcknowledgedAt: null },
        ],
      });
      // Mastered `audio_spoken` rows: stability at the 21-day floor, 3 productions over 2 sessions.
      await prisma.srsCardState.createMany({
        data: Array.from({ length: threshold }, (_, index) => ({
          userId: adopterId,
          itemType: "word",
          itemId: `pivot-${runId}-${index}`,
          skillDimension: "audio_spoken",
          stabilityDays: 21,
          productionSuccessCount: 3,
          productionSessionCount: 2,
        })),
      });

      const reader = new PivotLearnerStateReader(new PivotRepository());
      const learners = (await reader.listFastCasualLearners()).filter((learner) =>
        [adopterId, waitingId].includes(learner.userId),
      );

      expect(learners).toHaveLength(2);
      expect(learners.find((learner) => learner.userId === adopterId)).toEqual({
        userId: adopterId,
        track: "fast_casual",
        masteredSpoken: threshold,
        pivotAcknowledgedAt: acknowledgedAt,
      });
      expect(learners.find((learner) => learner.userId === waitingId)).toEqual({
        userId: waitingId,
        track: "fast_casual",
        masteredSpoken: 0,
        pivotAcknowledgedAt: null,
      });
    });

    it("returns a value, not insufficient, for both pivot tiles on the seeded fixtures (AC2)", async () => {
      const reader = new PivotLearnerStateReader(new PivotRepository());
      const service = new KpiReportService(new TelemetryReadRepository(prisma), reader);

      const report = await service.loadReport();

      // The seeded cohort guarantees a denominator of at least two Fast Casual learners and one
      // pivot-state member. The rest of the test database may add more learners; the tiles stay defined.
      expect(report.cleanHanziAdoption.insufficient).toBe(false);
      expect(report.cleanHanziAdoption.denominator).toBeGreaterThanOrEqual(2);
      expect(report.pivotChurnCohort.insufficient).toBe(false);
      expect(report.pivotChurnCohort.denominator).toBeGreaterThanOrEqual(1);
    });
  },
);
