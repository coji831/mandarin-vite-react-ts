/**
 * Unit tests for `config.observability.geminiCheckIntervalMs`
 * (Epic 33 / Story 33-3): `GEMINI_CHECK_INTERVAL_MS` defaults to 900000,
 * accepts custom integer ms, clamps below 60000 up to 60000, and falls back
 * to the default (with a warning) on a non-integer value.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { MockInstance } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_GEMINI_CHECK_INTERVAL_MS = process.env.GEMINI_CHECK_INTERVAL_MS;

async function loadConfigWith(value: string | undefined) {
  vi.resetModules();
  if (value === undefined) {
    delete process.env.GEMINI_CHECK_INTERVAL_MS;
  } else {
    process.env.GEMINI_CHECK_INTERVAL_MS = value;
  }
  const { config } = await import("../../config/index.js");
  return config;
}

describe("config.observability.geminiCheckIntervalMs (Story 33-3)", () => {
  let stderrSpy: MockInstance;

  beforeEach(() => {
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    if (ORIGINAL_GEMINI_CHECK_INTERVAL_MS === undefined) {
      delete process.env.GEMINI_CHECK_INTERVAL_MS;
    } else {
      process.env.GEMINI_CHECK_INTERVAL_MS = ORIGINAL_GEMINI_CHECK_INTERVAL_MS;
    }
  });

  it("defaults to 900000 when GEMINI_CHECK_INTERVAL_MS is unset or empty", async () => {
    expect((await loadConfigWith(undefined)).observability.geminiCheckIntervalMs).toBe(900_000);
    expect((await loadConfigWith("")).observability.geminiCheckIntervalMs).toBe(900_000);
  });

  it("accepts a custom integer interval", async () => {
    const config = await loadConfigWith("120000");

    expect(config.observability.geminiCheckIntervalMs).toBe(120_000);
  });

  it.each([
    ["1000", 60_000],
    ["59999", 60_000],
    ["60000", 60_000],
    ["-5", 60_000],
  ])("clamps GEMINI_CHECK_INTERVAL_MS=%s to >= 60000 (got %i)", async (raw, expected) => {
    const config = await loadConfigWith(raw);

    expect(config.observability.geminiCheckIntervalMs).toBe(expected);
  });

  it("falls back to 900000 and warns for a non-integer value", async () => {
    const config = await loadConfigWith("fifteen-minutes");

    expect(config.observability.geminiCheckIntervalMs).toBe(900_000);
    const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
    expect(warnings.filter((line) => line.includes("GEMINI_CHECK_INTERVAL_MS"))).toHaveLength(1);
  });
});
