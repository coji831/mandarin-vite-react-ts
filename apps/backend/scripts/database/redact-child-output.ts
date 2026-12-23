/**
 * @file apps/backend/scripts/database/redact-child-output.ts
 * @description Redact connection strings and datasource hosts from a child process's output before it is
 *   printed. Shared by `run-against-test-db.ts` and `migrate-test-db.ts`. Prisma quotes the host with
 *   backticks in its connection errors ("Can't reach database server at `host:port`"), and older output
 *   quotes it with double quotes, so both forms are replaced. Pure: no I/O.
 */

/** Strip connection strings and datasource hosts from child output before it is printed. */
export function redactChildOutput(text: string): string {
  return text
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "<redacted-url>")
    .replace(/ at "[^"]*"/g, ' at "<redacted-host>"')
    .replace(/ at `[^`]*`/g, " at `<redacted-host>`");
}
