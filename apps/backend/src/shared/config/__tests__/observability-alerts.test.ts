/**
 * Unit tests for the alert-evaluator env parsers (Epic 33 / Story 33-5):
 * `ALERT_EVAL_INTERVAL_MS` (60000), `ALERT_ERROR_RATE_THRESHOLD` (0.05),
 * `ALERT_ERROR_RATE_WINDOW_SECONDS` (300), `ALERT_ERROR_RATE_MIN_REQUESTS` (20)
 * and `ALERT_CONFIRMATIONS` (2). Unset/empty -> default; valid values pass
 * through; invalid or out-of-range values fall back to the default + one
 * warning (parseActivityTtlMonths pattern).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { MockInstance } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ALERT_ENV_KEYS = [
  "ALERT_EVAL_INTERVAL_MS",
  "ALERT_ERROR_RATE_THRESHOLD",
  "ALERT_ERROR_RATE_WINDOW_SECONDS",
  "ALERT_ERROR_RATE_MIN_REQUESTS",
  "ALERT_CONFIRMATIONS",
] as const;

type AlertEnvKey = (typeof ALERT_ENV_KEYS)[number];
type AlertOverrides = Partial<Record<AlertEnvKey, string>>;

const ORIGINAL_ENV = Object.fromEntries(
  ALERT_ENV_KEYS.map((key) => [key, process.env[key]]),
) as Record<AlertEnvKey, string | undefined>;

async function loadObservabilityConfig(overrides: AlertOverrides = {}) {
  vi.resetModules();
  for (const key of ALERT_ENV_KEYS) {
    const value = overrides[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  const { config } = await import("../../config/index.js");
  return config.observability;
}

describe("config.observability alert env vars (Story 33-5)", () => {
  let stderrSpy: MockInstance;

  beforeEach(() => {
    stderrSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    for (const key of ALERT_ENV_KEYS) {
      const original = ORIGINAL_ENV[key];
      if (original === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = original;
      }
    }
  });

  it("uses the documented defaults when the ALERT_* vars are unset or empty", async () => {
    const unset = await loadObservabilityConfig();
    expect(unset.alertEvalIntervalMs).toBe(60_000);
    expect(unset.alertErrorRateThreshold).toBe(0.05);
    expect(unset.alertErrorRateWindowSeconds).toBe(300);
    expect(unset.alertErrorRateMinRequests).toBe(20);
    expect(unset.alertConfirmations).toBe(2);

    const empty = await loadObservabilityConfig({
      ALERT_EVAL_INTERVAL_MS: "",
      ALERT_ERROR_RATE_THRESHOLD: "  ",
      ALERT_ERROR_RATE_WINDOW_SECONDS: "",
      ALERT_ERROR_RATE_MIN_REQUESTS: "",
      ALERT_CONFIRMATIONS: "",
    });
    expect(empty.alertEvalIntervalMs).toBe(60_000);
    expect(empty.alertErrorRateThreshold).toBe(0.05);
    expect(empty.alertErrorRateWindowSeconds).toBe(300);
    expect(empty.alertErrorRateMinRequests).toBe(20);
    expect(empty.alertConfirmations).toBe(2);
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it("accepts valid custom values within range", async () => {
    const config = await loadObservabilityConfig({
      ALERT_EVAL_INTERVAL_MS: "120000",
      ALERT_ERROR_RATE_THRESHOLD: "0.1",
      ALERT_ERROR_RATE_WINDOW_SECONDS: "600",
      ALERT_ERROR_RATE_MIN_REQUESTS: "100",
      ALERT_CONFIRMATIONS: "3",
    });

    expect(config.alertEvalIntervalMs).toBe(120_000);
    expect(config.alertErrorRateThreshold).toBe(0.1);
    expect(config.alertErrorRateWindowSeconds).toBe(600);
    expect(config.alertErrorRateMinRequests).toBe(100);
    expect(config.alertConfirmations).toBe(3);
    expect(stderrSpy).not.toHaveBeenCalled();
  });

  it.each(["60", "900"])(
    "accepts the inclusive window boundary ALERT_ERROR_RATE_WINDOW_SECONDS=%s",
    async (windowSeconds) => {
      const config = await loadObservabilityConfig({
        ALERT_ERROR_RATE_WINDOW_SECONDS: windowSeconds,
        ALERT_CONFIRMATIONS: "1",
      });

      expect(config.alertErrorRateWindowSeconds).toBe(Number(windowSeconds));
      expect(config.alertConfirmations).toBe(1);
    },
  );

  it.each(["abc", "999", "3600001", "0", "-5"])(
    "ALERT_EVAL_INTERVAL_MS=%j falls back to 60000 with a warning",
    async (raw) => {
      const config = await loadObservabilityConfig({ ALERT_EVAL_INTERVAL_MS: raw });

      expect(config.alertEvalIntervalMs).toBe(60_000);
      const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
      expect(
        warnings.filter((line) => line.includes("Invalid ALERT_EVAL_INTERVAL_MS")),
      ).toHaveLength(1);
    },
  );

  it.each(["abc", "0", "-0.1", "1.5"])(
    "ALERT_ERROR_RATE_THRESHOLD=%j falls back to 0.05 with a warning",
    async (raw) => {
      const config = await loadObservabilityConfig({ ALERT_ERROR_RATE_THRESHOLD: raw });

      expect(config.alertErrorRateThreshold).toBe(0.05);
      const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
      expect(
        warnings.filter((line) => line.includes("Invalid ALERT_ERROR_RATE_THRESHOLD")),
      ).toHaveLength(1);
    },
  );

  it.each(["abc", "59", "901", "-1"])(
    "ALERT_ERROR_RATE_WINDOW_SECONDS=%j falls back to 300 with a warning",
    async (raw) => {
      const config = await loadObservabilityConfig({ ALERT_ERROR_RATE_WINDOW_SECONDS: raw });

      expect(config.alertErrorRateWindowSeconds).toBe(300);
      const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
      expect(
        warnings.filter((line) => line.includes("Invalid ALERT_ERROR_RATE_WINDOW_SECONDS")),
      ).toHaveLength(1);
    },
  );

  it.each(["abc", "0", "1.5", "100001"])(
    "ALERT_ERROR_RATE_MIN_REQUESTS=%j falls back to 20 with a warning",
    async (raw) => {
      const config = await loadObservabilityConfig({ ALERT_ERROR_RATE_MIN_REQUESTS: raw });

      expect(config.alertErrorRateMinRequests).toBe(20);
      const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
      expect(
        warnings.filter((line) => line.includes("Invalid ALERT_ERROR_RATE_MIN_REQUESTS")),
      ).toHaveLength(1);
    },
  );

  it.each(["abc", "0", "101", "2.5"])(
    "ALERT_CONFIRMATIONS=%j falls back to 2 with a warning",
    async (raw) => {
      const config = await loadObservabilityConfig({ ALERT_CONFIRMATIONS: raw });

      expect(config.alertConfirmations).toBe(2);
      const warnings = stderrSpy.mock.calls.map((call) => String(call[0]));
      expect(warnings.filter((line) => line.includes("Invalid ALERT_CONFIRMATIONS"))).toHaveLength(
        1,
      );
    },
  );
});
