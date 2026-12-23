/**
 * @file apps/backend/tests/setup.ts
 * @description Vitest test setup - seeds deterministic test env; loads env vars for integration runs.
 *
 * Seeds JWT secrets BEFORE any test module imports `src/shared/config`, which
 * captures `JWT_SECRET`/`JWT_REFRESH_SECRET` at module-import time
 * (config/index.ts → JwtService.ts). Without this, the JwtService suite (and
 * anything constructing JwtService) fails 24/24 on a clean checkout where the
 * gitignored root `.env.local` is absent (CI quality gate). Setting the vars
 * here is safe: dotenv never overwrites an already-set variable, so the
 * seeded values survive the `.env.local` load below.
 *
 * The root `.env.local` loads only when `LOAD_ROOT_ENV` is `"true"`, which
 * `vitest.integration.config.ts` sets. Unit runs never read it. On those integration runs the
 * setup also copies `TEST_DATABASE_URL` into `DATABASE_URL` (refusing when they are equal), so
 * the app's Prisma client never reaches the shared dev database.
 *
 * The seed is a deliberately NON-SECRET, LOW-ENTROPY test constant — a long
 * lowercase marker phrase, NOT 64-char pure hex — so secret scanners
 * (GitGuardian/gitleaks) never flag it.
 */

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

process.env.JWT_SECRET = "ci-only-test-jwt-secret-not-a-real-secret-0123456789abcdef0123";
process.env.JWT_REFRESH_SECRET =
  "ci-only-test-jwt-refresh-secret-not-a-real-secret-0123456789abcdef0123";

/**
 * Point the app at the integration test database. Runs after the `.env.local` load and before any
 * test file imports `src/shared/config`, which reads `DATABASE_URL` at import time.
 *
 * `TEST_DATABASE_URL` is required for integration runs. The shared dev database is protected by an
 * in-memory comparison: equal values refuse the run. Values are never printed.
 */
function bindIntegrationDatabase(): void {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error(
      "Failed to start integration run: TEST_DATABASE_URL is not set. " +
        "Define TEST_DATABASE_URL in .env.local at the monorepo root (the Neon test branch).",
    );
  }
  if (testUrl === process.env.DATABASE_URL) {
    throw new Error(
      "Failed to start integration run: TEST_DATABASE_URL equals DATABASE_URL. " +
        "Refusing to run integration tests against the shared database; point TEST_DATABASE_URL at the test branch.",
    );
  }
  process.env.DATABASE_URL = testUrl;
}

// Load the monorepo-root .env.local explicitly (tests/ → apps/backend → apps → repo root).
// `quiet: true` keeps dotenv's "injected env" line out of the test output.
if (process.env.LOAD_ROOT_ENV === "true") {
  dotenv.config({
    path: fileURLToPath(new URL("../../../.env.local", import.meta.url)),
    quiet: true,
  });
  bindIntegrationDatabase();
}
