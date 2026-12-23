/**
 * @file apps/backend/prisma/fixture-user-gate.ts
 * @description The seed's default-deny gate for non-production fixtures. One rule decides both the step 26
 *   fixture users (test@example.com, demo@example.com) and the step 26b LIVE release-flag ON rows. Pure: it
 *   reads the environment it is given and performs no I/O.
 *
 *   The test-target wrapper (`scripts/database/run-against-test-db.ts`) sets `NODE_ENV=production` on its
 *   child so the dev `.env.local` cannot override the target, and it sets the wrapper marker. The rule is:
 *     - wrapper marker set to "1": a verified test-target run. The guard must pass (it throws if the marker
 *       run does not target the test branch) and the fixtures are created;
 *     - no marker, NODE_ENV explicitly "development" or "test": a local dev or test run, fixtures created;
 *     - anything else (NODE_ENV unset, "production", or any other value, with no marker): default-deny,
 *       fixtures and LIVE flag rows are skipped. An unknown environment never receives published passwords
 *       or flags switched ON.
 */
import {
  assertRunningOnTestDatabase,
  TEST_DB_WRAPPER_MARKER,
} from "../scripts/database/test-database-target.js";

/**
 * True when the seed should create the fixture test users and seed the LIVE release-flag ON rows. Default-deny:
 * true only for a verified test-target wrapper run or an explicit NODE_ENV of "development" or "test". Throws
 * `Failed to create fixture users: ...` when the wrapper marker is set but the run does not target the verified
 * test branch. The message names variables only, never a connection value.
 */
export function shouldCreateFixtureUsers(env: NodeJS.ProcessEnv): boolean {
  if (env[TEST_DB_WRAPPER_MARKER] === "1") {
    try {
      assertRunningOnTestDatabase(env);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to create fixture users: ${reason}`);
    }
    return true;
  }
  return env.NODE_ENV === "development" || env.NODE_ENV === "test";
}
