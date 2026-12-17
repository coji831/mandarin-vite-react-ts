/**
 * @file apps/backend/src/shared/utils/logger.ts
 * @description Structured JSON logger (Epic 33 / Story 33-1, decisions D1–D5).
 *
 * One JSON line per call — `{ timestamp, level, service, message,
 * requestId?, event?, context }` — written directly to `process.stdout`
 * (debug/info) or `process.stderr` (warn/error). Writing via the streams keeps
 * `console.*` out of backend `src`.
 *
 * Imports: the ALS request-context accessor and the context redactor only.
 * `LOG_LEVEL` is read from `process.env` directly (cached at module load) —
 * this module never imports `shared/config` because config imports the logger.
 *
 * Public API is unchanged: `createLogger(prefix)` and the `info`, `error`,
 * `warn`, `debug`, `cacheHit`, `cacheMiss`, `requestReceived`,
 * `requestCompleted` methods keep their signatures so existing call sites and
 * test mocks keep working.
 */

import { parseLogLevel, type LogLevel } from "../observability/log-level.js";
import { redact } from "../observability/redact.js";
import { currentRequestId } from "../observability/request-context.js";

export type { LogLevel } from "../observability/log-level.js";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/** Max characters of the raw `LOG_LEVEL` value echoed in the warning context. */
const INVALID_LOG_LEVEL_VALUE_CAP = 64;

const configured = parseLogLevel(process.env.LOG_LEVEL);
const activeLevel: LogLevel = configured.level;
if (configured.invalid) {
  // Emit a structured JSON record (not a plain-text line) so the stderr log
  // stream stays parseable and the raw env value is JSON-encoded (newlines and
  // other control characters escaped — no log injection).
  const invalidLogLevelRecord: LogRecord = {
    timestamp: new Date().toISOString(),
    level: "warn",
    service: "Logger",
    message: "Invalid LOG_LEVEL; falling back to info",
    context: {
      value: (process.env.LOG_LEVEL ?? "").slice(0, INVALID_LOG_LEVEL_VALUE_CAP),
      fallback: "info",
    },
  };
  process.stderr.write(`${JSON.stringify(invalidLogLevelRecord)}\n`);
}

interface LogRecord {
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  requestId?: string;
  event?: string;
  context: Record<string, unknown>;
}

function serializeError(error: Error): { name: string; message: string; stack: string } {
  return {
    name: error.name,
    message: error.message,
    stack: (error.stack ?? "").trim(),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}

/**
 * Argument mapping (D3):
 *   `(msg, Error)` -> `context.error = { name, message, stack }`
 *   `(msg, plainObject)` -> merged into `context`
 *   other / multiple args -> `context.args`
 */
function buildContext(args: unknown[]): Record<string, unknown> {
  if (args.length === 0) return {};
  if (args.length === 1) {
    const arg = args[0];
    if (arg instanceof Error) return { error: serializeError(arg) };
    if (isPlainObject(arg)) return { ...arg };
  }
  return { args };
}

/**
 * Logger class for consistent structured log emission.
 */
class Logger {
  private prefix: string;

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  /**
   * Log an informational message
   * @param msg - Message to log
   * @param args - Additional context arguments
   */
  info(msg: string, ...args: unknown[]): void {
    this.write("info", msg, args);
  }

  /**
   * Log an error message
   * @param msg - Error message
   * @param args - Error object or additional context
   */
  error(msg: string, ...args: unknown[]): void {
    this.write("error", msg, args);
  }

  /**
   * Log a cache hit (debug, `event: "cache_hit"`, `context.key`)
   * @param key - Cache key or path
   */
  cacheHit(key: string): void {
    this.write("debug", "Cache hit", [], "cache_hit", { key });
  }

  /**
   * Log a cache miss (debug, `event: "cache_miss"`, `context.key`)
   * @param key - Cache key or path
   */
  cacheMiss(key: string): void {
    this.write("debug", "Cache miss", [], "cache_miss", { key });
  }

  /**
   * Log a warning
   * @param msg - Warning message
   * @param args - Additional context arguments
   */
  warn(msg: string, ...args: unknown[]): void {
    this.write("warn", msg, args);
  }

  /**
   * Log a debug message
   * @param msg - Debug message
   * @param args - Additional context arguments
   */
  debug(msg: string, ...args: unknown[]): void {
    this.write("debug", msg, args);
  }

  /**
   * Emit a structured event line with an explicit machine event tag
   * (e.g. `gemini_health_check`). Context is redacted like any other call.
   * @param level - Log level
   * @param event - Machine event tag
   * @param message - Human-readable message
   * @param context - Structured context (merged + redacted)
   */
  event(
    level: LogLevel,
    event: string,
    message: string,
    context: Record<string, unknown> = {},
  ): void {
    this.write(level, message, [], event, context);
  }

  /**
   * Log request received (access-log event line)
   * @param method - HTTP method
   * @param path - Request path
   */
  requestReceived(method: string, path: string): void {
    this.write("info", "HTTP request received", [], "http_request", { method, path });
  }

  /**
   * Log request completed (access-log event line).
   *
   * Story 33-2 extends the zero-caller method additively: `details.status`
   * appends the HTTP status to the context and `details.requestId` is lifted
   * to the top-level `requestId` field (the ALS requestId still wins when both
   * are present). Calls without `details` keep the original context shape.
   */
  requestCompleted(
    method: string,
    path: string,
    durationMs: number,
    details?: { status?: number; requestId?: string },
  ): void {
    const context: Record<string, unknown> = { method, path };
    if (details?.status !== undefined) context.status = details.status;
    context.durationMs = durationMs;
    if (details?.requestId !== undefined) context.requestId = details.requestId;
    this.write("info", "HTTP request completed", [], "http_request", context);
  }

  private write(
    level: LogLevel,
    message: string,
    args: unknown[],
    event?: string,
    presetContext?: Record<string, unknown>,
  ): void {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[activeLevel]) return;

    const context = presetContext ? { ...presetContext } : buildContext(args);

    // Lift an explicit `context.requestId` to the envelope (the exception
    // filter passes one) — the ALS value wins when both are present.
    const explicitRequestId = context.requestId;
    if ("requestId" in context) delete context.requestId;
    const requestId =
      currentRequestId() ??
      (typeof explicitRequestId === "string" && explicitRequestId.length > 0
        ? explicitRequestId
        : undefined);

    const record: LogRecord = {
      timestamp: new Date().toISOString(),
      level,
      service: this.prefix,
      message,
      ...(requestId !== undefined ? { requestId } : {}),
      ...(event !== undefined ? { event } : {}),
      context: redact(context) as Record<string, unknown>,
    };

    const line = `${JSON.stringify(record)}\n`;
    if (level === "warn" || level === "error") {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }
}

/**
 * Create a logger instance with the given prefix
 * @param prefix - Service name written to the `service` field
 * @returns Logger instance
 */
export function createLogger(prefix: string): Logger {
  return new Logger(prefix);
}

export default { createLogger };
