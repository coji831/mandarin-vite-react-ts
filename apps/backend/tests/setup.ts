/**
 * @file apps/backend/tests/setup.ts
 * @description Vitest test setup - seeds deterministic test env; loads env vars for integration runs.
 *
 * Seeds JWT secrets BEFORE any test module imports `src/shared/config`, which
 * captures `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` at module-import time
 * (config/index.ts → JwtService.ts). Without this, the JwtService suite (and
 * anything constructing JwtService) fails 24/24 on a clean checkout where the
 * gitignored root `.env.local` is absent (CI quality gate). Setting the vars
 * here is safe: dotenv never overwrites an already-set variable, so the
 * seeded values survive the `.env.local` load below.
 *
 * The root `.env.local` loads only when `LOAD_ROOT_ENV` is `"true"`, which
 * `vitest.integration.config.ts` sets. Unit runs never read it. On those integration runs the
 * setup also copies `TEST_DATABASE_URL` into `DATABASE_URL` (refusing when both name the same
 * database, by parsed target, not by raw string), so the app's Prisma client never reaches the shared
 * dev database.
 *
 * The seed is a deliberately NON-SECRET, LOW-ENTROPY test constant — a long
 * lowercase marker phrase, NOT 64-char pure hex — so secret scanners
 * (GitGuardian/gitleaks) never flag it.
 */

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { resolveIntegrationDatabaseUrl } from "../scripts/database/test-database-target.js";

// Only Node 24 is supported (.nvmrc). On Node 26 hundreds of frontend tests fail for no code reason.
if (!process.versions.node.startsWith("24.")) {
  throw new Error(`Tests need Node 24, this is ${process.version}. See .nvmrc.`);
}

process.env.JWT_ACCESS_SECRET = "ci-only-test-jwt-secret-not-a-real-secret-0123456789abcdef0123";
process.env.JWT_REFRESH_SECRET =
  "ci-only-test-jwt-refresh-secret-not-a-real-secret-0123456789abcdef0123";

/**
 * Point the app at the integration test database. Runs after the `.env.local` load and before any
 * test file imports `src/shared/config`, which reads `DATABASE_URL` at import time.
 *
 * `TEST_DATABASE_URL` is required for integration runs. The shared dev database is protected by the
 * parsed-target guard (`resolveIntegrationDatabaseUrl`): a respelled URL naming the same database
 * refuses the run. Values are never printed.
 */
function bindIntegrationDatabase(): void {
  process.env.DATABASE_URL = resolveIntegrationDatabaseUrl(process.env);
}

// Load the monorepo-root .env.local explicitly (tests/ → apps/backend → apps → repo root).
// `quiet: true` keeps dotenv's "injected env" line out of the test output.
if (process.env.LOAD_ROOT_ENV === "true") {
  // The local database (npm run db:local) wins over .env.local.
  dotenv.config({
    path: fileURLToPath(new URL("../../../.env.db.local", import.meta.url)),
    quiet: true,
  });
  dotenv.config({
    path: fileURLToPath(new URL("../../../.env.local", import.meta.url)),
    quiet: true,
  });
  bindIntegrationDatabase();
}
