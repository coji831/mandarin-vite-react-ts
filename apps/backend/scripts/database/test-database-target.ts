/**
 * @file apps/backend/scripts/database/test-database-target.ts
 * @description Pure guard that picks the disposable test database URL for a script run. Returns
 *   `TEST_DATABASE_URL` from the environment and refuses when it is unset, empty, or equal to
 *   `DATABASE_URL` (the shared database). No I/O: the caller loads the environment first.
 */

/** Resolve the test database URL, or throw a message that names the variable and never the value. */
export function resolveTestDatabaseUrl(env: NodeJS.ProcessEnv): string {
  const testUrl = env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error(
      "Failed to run against test database: TEST_DATABASE_URL is not set. " +
        "Define TEST_DATABASE_URL in .env.local at the monorepo root (the Neon test branch).",
    );
  }
  if (testUrl === env.DATABASE_URL) {
    throw new Error(
      "Failed to run against test database: TEST_DATABASE_URL equals DATABASE_URL. " +
        "Refusing to run against the shared database; point TEST_DATABASE_URL at the test branch.",
    );
  }
  return testUrl;
}
