/**
 * @file apps/backend/tests/integration/helpers/db.ts
 * @description Shared helpers for DB-backed integration tests.
 *
 * Integration tests exercise Service + Repository + real Prisma against a
 * database. They require a reachable, SEEDED database — the assertions in
 * `tests/integration/**` expect the canonical Phase 2 seed data (see
 * `scripts/verify/verify-seed-counts.ts` for the exact counts).
 *
 * ⚠️  NEVER point these tests at the dev/prod database. The test database comes from
 * `TEST_DATABASE_URL` (the Neon `test` branch, cloned from dev). `tests/setup.ts` copies it into
 * `DATABASE_URL` for integration runs and refuses to run when the two are equal. Apply migrations to
 * it with `npm run db:test:migrate` before `npm run test:integration`.
 *
 * Usage pattern: top-level `const db = await checkDatabase();` then
 * `describe.skipIf(!db.available)("...", ...)`. When the DB is unreachable the
 * suite is skipped instead of hard-failing, so environments without a
 * database degrade gracefully (the default `npm test` already excludes
 * `tests/integration/**`).
 */

import { prisma } from "../../../src/shared/infrastructure/database/client.js";

export interface DbStatus {
  available: boolean;
  error?: string;
}

/**
 * Return the integration test database URL from `TEST_DATABASE_URL`.
 *
 * Throws when the variable is unset or empty. The throw happens only when a suite calls this, so
 * unit runs are unaffected. The variable is read from `.env.local` at the monorepo root, which
 * `tests/setup.ts` loads before any integration suite runs. `tests/setup.ts` also copies this value
 * into `DATABASE_URL` before the app config is imported, so the app's shared Prisma client points at
 * the test database for the whole integration run.
 */
export function getDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Failed to load integration database URL: TEST_DATABASE_URL is not set. " +
        "Define TEST_DATABASE_URL in .env.local at the monorepo root (the Neon test branch), " +
        "then run `npm run test:integration` in apps/backend.",
    );
  }
  return url;
}

/**
 * Probe the DB with `SELECT 1`. Returns a status instead of throwing on an unreachable database.
 * A missing `TEST_DATABASE_URL` is not a skip: `getDatabaseUrl()` throws before the probe runs.
 */
export async function checkDatabase(): Promise<DbStatus> {
  getDatabaseUrl();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { available: true };
  } catch (err) {
    return { available: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Disconnect the shared Prisma client after a suite finishes. */
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
