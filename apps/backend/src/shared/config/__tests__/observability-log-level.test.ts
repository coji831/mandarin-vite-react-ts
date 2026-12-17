/**
 * Unit tests for `config.observability.logLevel` (Epic 33 / Story 33-1):
 * mirrors LOG_LEVEL with the logger's validation and default `info`.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_LOG_LEVEL = process.env.LOG_LEVEL;

async function loadConfigWith(logLevel: string | undefined) {
  vi.resetModules();
  if (logLevel === undefined) {
    delete process.env.LOG_LEVEL;
  } else {
    process.env.LOG_LEVEL = logLevel;
  }
  const { config } = await import("../../config/index.js");
  return config;
}

describe("config.observability.logLevel (Story 33-1)", () => {
  let stderrSpy: MockInstance;

  beforeEach(() => {
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    if (ORIGINAL_LOG_LEVEL === undefined) {
      delete process.env.LOG_LEVEL;
    } else {
      process.env.LOG_LEVEL = ORIGINAL_LOG_LEVEL;
    }
  });

  it("defaults to info when LOG_LEVEL is unset", async () => {
    const config = await loadConfigWith(undefined);

    expect(config.observability.logLevel).toBe("info");
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it.each(["debug", "info", "warn", "error"])("accepts LOG_LEVEL=%s", async (level) => {
    const config = await loadConfigWith(level);

    expect(config.observability.logLevel).toBe(level);
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("falls back to info for an invalid value and warns once (via the logger)", async () => {
    const config = await loadConfigWith("trace");

    expect(config.observability.logLevel).toBe("info");
    const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
    expect(warnings.filter((line) => line.includes("LOG_LEVEL"))).toHaveLength(1);
  });
});
