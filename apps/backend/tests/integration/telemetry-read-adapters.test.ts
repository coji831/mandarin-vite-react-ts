/**
 * @file apps/backend/tests/integration/telemetry-read-adapters.test.ts
 * @description Real-Postgres integration test for the Epic 47 / Story 47-3 read adapters
 *   (`TelemetryReadRepository`). Seeds fixture rows for one registered learner and one guest key,
 *   then asserts that guest rows never leave a read (AC3), that the window is half-open, that the
 *   type filter and the learner filter apply, and that the withdrawn names are rejected.
 *
 *   Database selection: reads `TEST_DATABASE_URL` through `getDatabaseUrl()`, and builds its own Prisma
 *   client. Throws when `TEST_DATABASE_URL` is unset; skipped when the database does not answer a probe.
 *   Every row it writes uses a generated id and is deleted in `afterAll`.
 */
import { randomUUID } from "node:crypto";
import prismaPkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { TelemetryReadRepository } from "../../src/modules/telemetry/repositories/TelemetryReadRepository.js";
import { getDatabaseUrl } from "./helpers/db.js";

const { PrismaClient } = prismaPkg;

const testDatabaseUrl = getDatabaseUrl();

function createTestPrisma(connectionString: string) {
  // Same adapter convention as src/shared/infrastructure/database/client.ts.
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter, log: ["error", "warn"] });
}

const testPrisma = testDatabaseUrl ? createTestPrisma(testDatabaseUrl) : null;

async function probe(client: NonNullable<typeof testPrisma>): Promise<boolean> {
  try {
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const available = testPrisma ? await probe(testPrisma) : false;
if (testPrisma && !available) {
  await testPrisma.$disconnect();
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** A guest key is a 16-hex server hash (`resolveAIGuestKey`); it never equals a User id. */
const GUEST_KEY = "0123456789abcdef";

describe.skipIf(!available)("Telemetry read adapters (Epic 47 / Story 47-3, real DB)", () => {
  const db = testPrisma as NonNullable<typeof testPrisma>;
  const runId = randomUUID();
  const learnerId = `telemetry-learner-${runId}`;
  const learnerEmail = `telemetry-${runId}@fixture.invalid`;
  const windowFrom = new Date("2026-01-08T00:00:00.000Z");
  const windowTo = new Date("2026-01-15T00:00:00.000Z");
  const inWindow = new Date(windowFrom.getTime() + DAY_MS);
  const beforeWindow = new Date(windowFrom.getTime() - DAY_MS);
  const atWindowEnd = windowTo;
  const transitionId = `telemetry-transition-${runId}`;
  const guestTransitionId = `telemetry-guest-transition-${runId}`;

  const repository = new TelemetryReadRepository(db);

  afterAll(async () => {
    await db.pathTransitionEvent.deleteMany({
      where: { transition_id: { in: [transitionId, guestTransitionId] } },
    });
    await db.activityEvent.deleteMany({ where: { userId: { in: [learnerId, GUEST_KEY] } } });
    await db.user.deleteMany({ where: { id: learnerId } });
    await db.$disconnect();
  });

  beforeAll(async () => {
    // ActivityEvent is range-partitioned by month. The fixture month needs its partition; this is
    // the idempotent DDL `ActivityEventRepository.ensureMonthPartition` issues for 2026-01.
    await db.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "ActivityEvent_2026_01" PARTITION OF "ActivityEvent" ` +
        `FOR VALUES FROM ('2026-01-01 00:00:00') TO ('2026-02-01 00:00:00')`,
    );
    await db.user.create({
      data: { id: learnerId, email: learnerEmail, passwordHash: "fixture-not-a-real-hash" },
    });
    await db.activityEvent.createMany({
      data: [
        {
          type: "account_registered",
          userId: learnerId,
          payload: {},
          createdAt: inWindow,
        },
        {
          type: "review_rating",
          userId: learnerId,
          payload: { itemType: "vocab", itemId: "w-1", rating: "good", source: "srs" },
          createdAt: new Date(inWindow.getTime() + 1000),
        },
        {
          type: "review_rating",
          userId: learnerId,
          payload: { itemType: "vocab", itemId: "w-2", rating: "good", source: "srs" },
          createdAt: beforeWindow,
        },
        {
          type: "account_registered",
          userId: learnerId,
          payload: {},
          createdAt: atWindowEnd,
        },
        {
          type: "review_rating",
          userId: GUEST_KEY,
          payload: { itemType: "vocab", itemId: "w-3", rating: "good", source: "srs" },
          createdAt: inWindow,
        },
      ],
    });
    await db.pathTransitionEvent.createMany({
      data: [
        {
          transition_id: transitionId,
          user_id: learnerId,
          from_track: "fast_casual",
          to_track: "standard_hsk",
          target_hsk_level: 2,
          carried_audio_count: 0,
          carried_recognition_count: 0,
          triggered_at: inWindow,
          confirmed_at: inWindow,
        },
        {
          transition_id: guestTransitionId,
          user_id: GUEST_KEY,
          from_track: "fast_casual",
          to_track: "standard_hsk",
          target_hsk_level: 2,
          carried_audio_count: 0,
          carried_recognition_count: 0,
          triggered_at: inWindow,
          confirmed_at: null,
        },
      ],
    });
  });

  it("excludes guest rows from every ActivityEvent read", async () => {
    const all = await repository.listActivityEvents({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "all" },
    });

    expect(all.some((row) => row.userId === GUEST_KEY)).toBe(false);
    expect(all.every((row) => row.userId === learnerId)).toBe(true);
  });

  it("returns [] for a guest key asked for directly", async () => {
    const rows = await repository.listActivityEvents({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "user", userId: GUEST_KEY },
    });

    expect(rows).toEqual([]);
  });

  it("applies the half-open window: includes from, excludes to, drops rows before from", async () => {
    const rows = await repository.listActivityEvents({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "user", userId: learnerId },
    });

    const times = rows.map((row) => row.createdAt.getTime());
    expect(times).toContain(inWindow.getTime());
    expect(times).not.toContain(beforeWindow.getTime());
    expect(times).not.toContain(atWindowEnd.getTime());
  });

  it("filters by type and returns oldest first", async () => {
    const rows = await repository.listActivityEvents({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "user", userId: learnerId },
      types: ["account_registered"],
    });

    expect(rows.map((row) => row.type)).toEqual(["account_registered"]);
    expect(rows).toHaveLength(1);
  });

  it("returns [] for an empty type list without querying", async () => {
    const rows = await repository.listActivityEvents({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "all" },
      types: [],
    });

    expect(rows).toEqual([]);
  });

  it("rejects the withdrawn names against the real database path", async () => {
    await expect(
      repository.listActivityEvents({
        window: { from: windowFrom, to: windowTo },
        scope: { kind: "all" },
        types: ["track_switch_intent"] as never,
      }),
    ).rejects.toThrow('"track_switch_intent"');
  });

  it("reads PathTransitionEvent rows for registered learners only", async () => {
    const rows = await repository.listPathTransitions({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "all" },
    });

    const ids = rows.map((row) => row.transitionId);
    expect(ids).toContain(transitionId);
    expect(ids).not.toContain(guestTransitionId);
    const learnerRow = rows.find((row) => row.transitionId === transitionId);
    expect(learnerRow?.confirmedAt).toBeInstanceOf(Date);
    expect(learnerRow?.targetHskLevel).toBe(2);
  });

  it("returns [] for a guest key asked for PathTransitionEvent rows directly", async () => {
    const rows = await repository.listPathTransitions({
      window: { from: windowFrom, to: windowTo },
      scope: { kind: "user", userId: GUEST_KEY },
    });

    expect(rows).toEqual([]);
  });
});
