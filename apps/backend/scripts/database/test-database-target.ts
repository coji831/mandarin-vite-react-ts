/**
 * @file apps/backend/scripts/database/test-database-target.ts
 * @description Pure guards that keep row-writing script runs on the disposable test database.
 *   `resolveTestDatabaseUrl` returns `TEST_DATABASE_URL` only when it is set and names a different
 *   database from `DATABASE_URL`. `buildTestRunChildEnv` builds the environment of the one child run that
 *   may write: `DATABASE_URL` set to the test URL, plus `TEST_DB_WRAPPER_MARKER`. `assertRunningOnTestDatabase`
 *   is called at the top of each writing script and refuses unless the marker is present and `DATABASE_URL`
 *   names the test database, so a script started by hand cannot reach the shared database.
 *
 *   "Names the same database" compares the parsed connection target, not the raw string: two URLs are one
 *   database when they share a Neon endpoint id (from the host, pooled or direct, or from the
 *   `options=endpoint=` parameter), or when host, port and database name all match. Query-parameter order
 *   and the `-pooler` host suffix therefore cannot slip a shared target past the guard.
 *
 *   No I/O: the caller loads the environment first. Error text names variables only, never their values.
 */

/** Set to "1" only on the child that `run-against-test-db.ts` spawns. A script started by hand never has it. */
export const TEST_DB_WRAPPER_MARKER = "PINYINPAL_TEST_DB_WRAPPER";

const DEFINE_TEST_URL_HINT =
  "Define TEST_DATABASE_URL in .env.local at the monorepo root (the Neon test branch).";

/** The fields that decide whether two connection URLs name one database. */
interface DatabaseTarget {
  /** Neon endpoint ids (`ep-...`) found in the host or the `options=endpoint=` parameter. */
  endpointIds: string[];
  /** Lowercased host with the Neon `-pooler` suffix removed. */
  host: string;
  port: string;
  database: string;
}

const DEFAULT_POSTGRES_PORT = "5432";

/** Parse a connection URL into its target fields. Throws naming the variable, never the value. */
function parseDatabaseTarget(url: string, variable: string): DatabaseTarget {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      `Failed to compare database targets: ${variable} is not a valid connection URL`,
    );
  }
  const rawHost = parsed.hostname.toLowerCase();
  const endpointIds: string[] = [];
  const hostEndpoint = /^(ep-[a-z0-9-]+?)(?:-pooler)?\./.exec(rawHost);
  if (hostEndpoint) {
    endpointIds.push(hostEndpoint[1]);
  }
  const optionsEndpoint = /(?:^|[\s,])endpoint=(ep-[a-z0-9-]+)/.exec(
    parsed.searchParams.get("options") ?? "",
  );
  if (optionsEndpoint) {
    endpointIds.push(optionsEndpoint[1]);
  }
  let database: string;
  try {
    database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  } catch {
    throw new Error(
      `Failed to compare database targets: ${variable} has a malformed percent-escape in its database name`,
    );
  }
  return {
    endpointIds,
    host: rawHost.replace(/-pooler(?=\.)/, ""),
    port: parsed.port || DEFAULT_POSTGRES_PORT,
    database,
  };
}

/**
 * True when both URLs name one database: they share a Neon endpoint id, or host, port and database
 * name all match. Credentials and query-parameter order do not count.
 */
export function isSameDatabaseTarget(testUrl: string, otherUrl: string): boolean {
  const test = parseDatabaseTarget(testUrl, "TEST_DATABASE_URL");
  const other = parseDatabaseTarget(otherUrl, "DATABASE_URL");
  if (test.endpointIds.some((id) => other.endpointIds.includes(id))) {
    return true;
  }
  return test.host === other.host && test.port === other.port && test.database === other.database;
}

/**
 * Resolve the test database URL, or throw a message that names the variable and never the value.
 * `action` completes the `Failed to {action}` prefix, so each caller reports its own verb.
 */
export function resolveTestDatabaseUrl(
  env: NodeJS.ProcessEnv,
  action = "run against test database",
): string {
  const testUrl = env.TEST_DATABASE_URL;
  if (!testUrl) {
    throw new Error(`Failed to ${action}: TEST_DATABASE_URL is not set. ${DEFINE_TEST_URL_HINT}`);
  }
  if (env.DATABASE_URL && isSameDatabaseTarget(testUrl, env.DATABASE_URL)) {
    throw new Error(
      `Failed to ${action}: TEST_DATABASE_URL names the same database as DATABASE_URL. ` +
        "Refusing to run against the shared database; point TEST_DATABASE_URL at the test branch.",
    );
  }
  return testUrl;
}

/**
 * The `DATABASE_URL` an integration run binds: `TEST_DATABASE_URL` after the same parsed-target guard the
 * scripts use. `tests/setup.ts` calls this, so the integration path and the script path refuse alike.
 */
export function resolveIntegrationDatabaseUrl(env: NodeJS.ProcessEnv): string {
  return resolveTestDatabaseUrl(env, "start integration run");
}

/**
 * Build the environment for the one child run that may write to the test database. Throws the
 * refusal from `resolveTestDatabaseUrl` when the test target is unset or is the shared database.
 */
export function buildTestRunChildEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const testUrl = resolveTestDatabaseUrl(env);
  return {
    ...env,
    DATABASE_URL: testUrl,
    NODE_ENV: "production",
    [TEST_DB_WRAPPER_MARKER]: "1",
  };
}

/**
 * Refuse unless this process was started by `run-against-test-db.ts` and `DATABASE_URL` names the test
 * database. The reason is thrown as a plain message; the calling script adds its own
 * `Failed to {action} {resource}` prefix.
 */
export function assertRunningOnTestDatabase(env: NodeJS.ProcessEnv): void {
  if (env[TEST_DB_WRAPPER_MARKER] !== "1") {
    throw new Error(
      `${TEST_DB_WRAPPER_MARKER} is not set: run this script through npm run db:test:run, which points DATABASE_URL at TEST_DATABASE_URL`,
    );
  }
  if (!env.TEST_DATABASE_URL) {
    throw new Error(`TEST_DATABASE_URL is not set. ${DEFINE_TEST_URL_HINT}`);
  }
  if (!env.DATABASE_URL || !isSameDatabaseTarget(env.TEST_DATABASE_URL, env.DATABASE_URL)) {
    throw new Error(
      "DATABASE_URL is not TEST_DATABASE_URL; refusing to write to a database other than the test branch",
    );
  }
}
