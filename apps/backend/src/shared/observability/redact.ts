/**
 * @file apps/backend/src/shared/observability/redact.ts
 * @description PII-safe deep-walk redaction for structured log context
 * (Epic 33 / Story 33-1, decision D5).
 *
 * Rules:
 *   - Any key matching `SENSITIVE_KEY_PATTERN` is replaced with `"[REDACTED]"`.
 *   - Walks at most `MAX_REDACT_DEPTH` (5) levels deep; deeper values become
 *     `"[MaxDepth]"`.
 *   - Cycle-safe: a back-reference on the current walk path becomes
 *     `"[Circular]"` (shared, non-cyclic references are preserved).
 *   - Strings longer than `MAX_STRING_LENGTH` (500 chars) are truncated.
 *   - `Error` values become `{ name, message, stack }` (stack trimmed) so
 *     nested errors survive `JSON.stringify`.
 */

export const REDACTED = "[REDACTED]";
export const MAX_REDACT_DEPTH = 5;
export const MAX_STRING_LENGTH = 500;
export const SENSITIVE_KEY_PATTERN =
  /authorization|cookie|set-cookie|password|token|secret|email|jwt|api[_-]?key|credentials/i;

function capString(value: string): string {
  return value.length > MAX_STRING_LENGTH ? value.slice(0, MAX_STRING_LENGTH) : value;
}

function redactError(error: Error): Record<string, unknown> {
  return {
    name: error.name,
    message: capString(error.message),
    stack: capString((error.stack ?? "").trim()),
  };
}

function redactValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value === null || value === undefined) return value;

  const type = typeof value;
  if (type === "string") return capString(value as string);
  if (type === "number" || type === "boolean") return value;
  if (type === "bigint") return (value as bigint).toString();
  if (type === "function") return "[Function]";
  if (type === "symbol") return String(value);

  // Objects from here on.
  if (depth > MAX_REDACT_DEPTH) return "[MaxDepth]";

  if (value instanceof Error) return redactError(value);

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "Invalid Date" : value.toISOString();
  }

  const objectValue = value as object;
  if (seen.has(objectValue)) return "[Circular]";
  seen.add(objectValue);

  try {
    if (Array.isArray(value)) {
      return value.map((item) => redactValue(item, depth + 1, seen));
    }

    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key)
        ? REDACTED
        : redactValue(child, depth + 1, seen);
    }
    return result;
  } finally {
    seen.delete(objectValue);
  }
}

/**
 * Deep-walk a value and return a JSON-safe, PII-redacted copy.
 * Never mutates its input.
 */
export function redact(value: unknown): unknown {
  return redactValue(value, 0, new WeakSet<object>());
}
