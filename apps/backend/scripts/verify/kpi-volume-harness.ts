/**
 * @file apps/backend/scripts/verify/kpi-volume-harness.ts
 * @description Epic 47 / Story 47-G2 whole-log KPI volume harness. Seeds 1,000,000 `ActivityEvent`
 *   rows for 1,000 registered fixture users on the disposable test database, times the whole-log KPI
 *   report (`KpiReportService.loadReport`) over 30 runs, prints the p95 against the 40 s owner
 *   threshold, and deletes its own rows afterwards. Verification only: not a production path, and it
 *   adds no index (the index is epic 32's).
 *
 *   The rows sit in the December 2026 ActivityEvent partition (2026-12-01 to 2026-12-14), the only
 *   partition the harness can write to without a new migration. The harness never writes outside
 *   the `volume-user-*` fixture users.
 *
 *   Run through the test-branch wrapper so DATABASE_URL is TEST_DATABASE_URL, never the dev database:
 *     cd apps/backend && npm run db:test:run -- scripts/verify/kpi-volume-harness.ts
 *
 *   Exit code is 0 when p95 is at or under 40000 ms, 1 when it is over, and 1 on any failure.
 */
import { performance } from "node:perf_hooks";
import { Prisma } from "@prisma/client";
import { prisma } from "../client.js";
import { PivotLearnerStateReader } from "../../src/modules/pivot/services/PivotLearnerStateReader.js";
import { PivotRepository } from "../../src/modules/pivot/repositories/PivotRepository.js";
import { TelemetryReadRepository } from "../../src/modules/telemetry/repositories/TelemetryReadRepository.js";
import { KpiReportService } from "../../src/modules/telemetry/services/KpiReportService.js";

const VOLUME_ROWS = 1_000_000;
const BATCH_ROWS = 100_000;
const FIXTURE_USERS = 1_000;
const RUNS = 30;
const P95_THRESHOLD_MS = 40_000;
const USER_PREFIX = "volume-user-";
const EVENT_TYPES = [
  "review_rating",
  "pinyin_reveal_logged",
  "speaking_session_logged",
  "quiz_completed",
];

function p95Index(runs: number): number {
  return Math.ceil(0.95 * runs) - 1;
}

function fixtureUserIds(): string[] {
  return Array.from({ length: FIXTURE_USERS }, (_, index) => `${USER_PREFIX}${index}`);
}

async function ensureFixtureUsers(): Promise<void> {
  await prisma.user.createMany({
    data: fixtureUserIds().map((id) => ({
      id,
      email: `${id}@volume.test.invalid`,
      passwordHash: "fixture-not-a-credential",
    })),
    skipDuplicates: true,
  });
}

async function clearVolumeRows(): Promise<number> {
  return prisma.activityEvent
    .deleteMany({ where: { userId: { startsWith: USER_PREFIX } } })
    .then((r) => r.count);
}

/** Insert `VOLUME_ROWS` rows in batches with one `generate_series` statement per batch. */
async function seedVolumeRows(): Promise<{ rows: number; elapsedMs: number }> {
  const started = performance.now();
  const typeArray = Prisma.raw(`ARRAY[${EVENT_TYPES.map((t) => `'${t}'`).join(",")}]`);
  for (let from = 1; from <= VOLUME_ROWS; from += BATCH_ROWS) {
    const to = Math.min(from + BATCH_ROWS - 1, VOLUME_ROWS);
    await prisma.$executeRaw(Prisma.sql`
      INSERT INTO "ActivityEvent" ("id", "type", "userId", "payload", "createdAt")
      SELECT
        gen_random_uuid()::text,
        (${typeArray})[1 + (g % CAST(${EVENT_TYPES.length} AS integer))],
        CAST(${USER_PREFIX} AS text) || CAST((g % CAST(${FIXTURE_USERS} AS integer)) AS text),
        '{}'::jsonb,
        TIMESTAMP '2026-12-01 00:00:00' + ((g % 20160) * INTERVAL '1 minute')
      FROM generate_series(CAST(${from} AS integer), CAST(${to} AS integer)) AS g
    `);
  }
  const elapsedMs = performance.now() - started;
  const rows = await prisma.activityEvent.count({ where: { userId: { startsWith: USER_PREFIX } } });
  return { rows, elapsedMs };
}

async function timeWholeLogReport(): Promise<number[]> {
  const service = new KpiReportService(
    new TelemetryReadRepository(prisma),
    new PivotLearnerStateReader(new PivotRepository()),
  );
  const timings: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const started = performance.now();
    await service.loadReport();
    timings.push(performance.now() - started);
  }
  return timings;
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "Failed to run KPI volume harness: DATABASE_URL is not set in the process environment",
    );
  }

  await ensureFixtureUsers();
  const previous = await clearVolumeRows();
  console.log(`cleared ${previous} rows from an earlier harness run`);

  let cleaned = 0;
  try {
    const seeded = await seedVolumeRows();
    const totalRows = await prisma.activityEvent.count();
    console.log(
      `seeded volume rows: ${seeded.rows} (target ${VOLUME_ROWS}) in ${(seeded.elapsedMs / 1000).toFixed(1)} s; whole ActivityEvent log: ${totalRows} rows`,
    );

    const timings = await timeWholeLogReport();
    const sorted = [...timings].sort((a, b) => a - b);
    const p95 = sorted[p95Index(RUNS)];
    const median = sorted[Math.floor(RUNS / 2)];
    console.log(`runs: ${RUNS}`);
    console.log(
      `whole-log KPI report ms: min ${sorted[0].toFixed(0)}, median ${median.toFixed(0)}, p95 ${p95.toFixed(0)}, max ${sorted[RUNS - 1].toFixed(0)}`,
    );
    const verdict = p95 <= P95_THRESHOLD_MS ? "PASS" : "FAIL";
    console.log(`threshold p95 <= ${P95_THRESHOLD_MS} ms: ${verdict}`);
    if (verdict === "FAIL") {
      process.exitCode = 1;
    }
  } finally {
    cleaned = await clearVolumeRows();
    console.log(`cleaned up ${cleaned} volume rows`);
  }
}

main()
  .catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Failed to run KPI volume harness: ${reason}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
