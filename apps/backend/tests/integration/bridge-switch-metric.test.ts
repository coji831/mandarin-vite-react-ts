/**
 * @file apps/backend/tests/integration/bridge-switch-metric.test.ts
 * @description Real-Postgres test for Epic 47 / ENH-47-SWITCH: a real bridge confirm writes one
 *   `PathTransitionEvent`, and the switch adoption metric reads that row back through
 *   `TelemetryReadRepository`. No fixture inserts a transition row.
 *
 *   Database selection: `tests/setup.ts` copies `TEST_DATABASE_URL` to `DATABASE_URL`, so the shared
 *   Prisma client points at the test database. Skipped when `TEST_DATABASE_URL` is unset.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { BridgeRepository } from "../../src/modules/bridge/repositories/BridgeRepository.js";
import { BridgeConfirmService } from "../../src/modules/bridge/services/BridgeConfirmService.js";
import { LearnerTrackService } from "../../src/modules/progression/services/LearnerTrackService.js";
import { TelemetryReadRepository } from "../../src/modules/telemetry/repositories/TelemetryReadRepository.js";
import { computeSwitchAdoption } from "../../src/modules/telemetry/services/switchAdoption.js";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { getDatabaseUrl } from "./helpers/db.js";

describe.skipIf(!getDatabaseUrl())("Switch metric over a real bridge confirm (real DB)", () => {
  const runId = randomUUID();
  const userId = `bridge-switch-${runId}`;
  const startedAt = new Date(Date.now() - 60_000);
  const reader = new TelemetryReadRepository(prisma);

  const read = () =>
    reader.listPathTransitions({
      window: { from: startedAt, to: new Date(Date.now() + 60_000) },
      scope: { kind: "user", userId },
    });

  beforeAll(async () => {
    await prisma.user.create({
      data: {
        id: userId,
        email: `bridge-switch-${runId}@fixture.invalid`,
        passwordHash: "fixture-not-a-real-hash",
      },
    });
    await prisma.phaseGate.create({ data: { userId, track: "fast_casual" } });
  });

  afterAll(async () => {
    await prisma.bridgeQueueItem.deleteMany({ where: { user_id: userId } });
    await prisma.pathTransitionEvent.deleteMany({ where: { user_id: userId } });
    await prisma.learnerTrackHistory.deleteMany({ where: { userId } });
    await prisma.phaseGate.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("counts one completed switch after one confirm, and still one after a replay", async () => {
    expect(computeSwitchAdoption(await read()).insufficient).toBe(true);

    const service = new BridgeConfirmService(new BridgeRepository(), new LearnerTrackService());
    const first = await service.confirm(userId, `key-${runId}`);
    const replay = await service.confirm(userId, `key-${runId}`);

    expect(replay.replayed).toBe(true);
    const rows = await read();
    expect(rows.map((row) => row.transitionId)).toEqual([first.transition?.transitionId]);
    expect(computeSwitchAdoption(rows)).toEqual({
      value: 1,
      insufficient: false,
      numerator: 1,
      denominator: 1,
    });
  });
});
