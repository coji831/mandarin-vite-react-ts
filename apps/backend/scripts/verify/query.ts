/**
 * @file apps/backend/scripts/verify/query.ts
 * @description Read-only SQL helper for verification. Runs one SQL statement from a `.sql` file
 *   against the configured database and prints the result rows as JSON.
 *
 * Usage:
 *   cd apps/backend && npx tsx scripts/verify/query.ts <path-to-file.sql>
 *
 * Rules:
 *   - The statement runs inside a READ ONLY transaction, so any write fails in Postgres.
 *   - The file must hold a single statement. It is sent over the extended query protocol, so
 *     Postgres rejects multi-statement input and the input cannot end the transaction and go on.
 *     Prisma's raw API cannot select that protocol, so this script uses `pg` directly.
 *   - Rows print as a JSON array on stdout. int8 and numeric values print as strings. timestamp
 *     without time zone and date values print as the text Postgres stores, independent of the
 *     machine timezone.
 *   - Exit code is 0 on success and 1 on any failure (missing argument, unreadable file, SQL error).
 */

import fs from "node:fs";
import path from "node:path";
import pg, { type QueryConfig } from "pg";
import { config } from "../../src/shared/config/index.js";

const DEFAULT_EXIT_CODE = 1;

/**
 * Postgres OIDs returned as their text form: timestamp without time zone (1114) and date (1082).
 * The default pg parser reads both as machine-local Dates, so JSON output shifts the value by the
 * machine's UTC offset. The text form has no zone to shift and prints the value as stored.
 */
const TEXT_PASSTHROUGH_OIDS: ReadonlySet<number> = new Set([1114, 1082]);

function identityParser(value: string): string {
  return value;
}

/** pg type-parser lookup: text passthrough for the timestamp and date OIDs, pg defaults otherwise. */
function verifyTypeParser(oid: number, format?: "text" | "binary"): (value: string) => unknown {
  if (TEXT_PASSTHROUGH_OIDS.has(oid)) {
    return identityParser;
  }
  return pg.types.getTypeParser(oid, format) as (value: string) => unknown;
}

async function queryReadOnly(sql: string): Promise<unknown[]> {
  const client = new pg.Client({
    connectionString: config.databaseUrl,
    types: { getTypeParser: verifyTypeParser },
  });
  await client.connect();
  try {
    await client.query("BEGIN READ ONLY");
    const statement: QueryConfig & { queryMode: "extended" } = {
      text: sql,
      queryMode: "extended",
    };
    const result = await client.query(statement);
    return result.rows;
  } finally {
    // Closing the connection discards the open transaction.
    await client.end();
  }
}

async function main(): Promise<void> {
  const sqlArg = process.argv[2];
  if (!sqlArg) {
    throw new Error("Failed to run read-only query: pass the path to a .sql file as the argument");
  }

  const sqlPath = path.resolve(sqlArg);
  let sql: string;
  try {
    sql = fs.readFileSync(sqlPath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read SQL file ${sqlPath}: ${reason}`);
  }

  const rows = await queryReadOnly(sql);
  console.log(JSON.stringify(rows, null, 2));
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(message);
  process.exitCode = DEFAULT_EXIT_CODE;
});
