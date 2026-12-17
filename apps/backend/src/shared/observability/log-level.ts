/**
 * @file apps/backend/src/shared/observability/log-level.ts
 * @description Shared `LOG_LEVEL` parser (Epic 33 / Story 33-1, decision D2).
 *
 * Lives outside `utils/logger.ts` so `shared/config` can mirror the same
 * validation without importing a new symbol from the logger module — existing
 * tests mock the logger module with only `createLogger`, and config already
 * imports the logger for its own startup log.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVELS: readonly LogLevel[] = ["debug", "info", "warn", "error"];

export interface ParsedLogLevel {
  level: LogLevel;
  invalid: boolean;
}

/**
 * Parse a raw `LOG_LEVEL` value. Unset/empty → `info` (silent). Values are
 * trimmed and lower-cased; anything outside `debug|info|warn|error` resolves
 * to `info` with `invalid: true` so the caller can warn once.
 */
export function parseLogLevel(raw: string | undefined): ParsedLogLevel {
  if (raw === undefined) return { level: "info", invalid: false };
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === "") return { level: "info", invalid: false };
  if ((LOG_LEVELS as readonly string[]).includes(trimmed)) {
    return { level: trimmed as LogLevel, invalid: false };
  }
  return { level: "info", invalid: true };
}
