/**
 * @file apps/backend/src/modules/activity/__tests__/activity-retention-config.test.ts
 * @description Unit tests for `ACTIVITY_EVENT_TTL_MONTHS` parsing (Epic 32 /
 *   Story 32-4): default 24 when unset, valid 12/24 accepted, invalid or
 *   out-of-range values fall back to 24 with a warning.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";

// Hermetic env — `config` is evaluated fresh per test via `vi.resetModules()`.
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_TTL = process.env.ACTIVITY_EVENT_TTL_MONTHS;

async function loadConfigWith(raw: string | undefined) {
  vi.resetModules();
  if (raw === undefined) {
    delete process.env.ACTIVITY_EVENT_TTL_MONTHS;
  } else {
    process.env.ACTIVITY_EVENT_TTL_MONTHS = raw;
  }
  const { config } = await import("../../../shared/config/index.js");
  return config;
}

function ttlWarns(warnSpy: { mock: { calls: Array<Array<unknown>> } }): Array<Array<unknown>> {
  return warnSpy.mock.calls.filter((call) => String(call[0]).includes("ACTIVITY_EVENT_TTL_MONTHS"));
}

describe("config.activity.eventTtlMonths (Story 32-4)", () => {
  let warnSpy: MockInstance;

  beforeEach(() => {
    warnSpy = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    if (ORIGINAL_TTL === undefined) {
      delete process.env.ACTIVITY_EVENT_TTL_MONTHS;
    } else {
      process.env.ACTIVITY_EVENT_TTL_MONTHS = ORIGINAL_TTL;
    }
  });

  it("defaults to 24 when ACTIVITY_EVENT_TTL_MONTHS is unset", async () => {
    const config = await loadConfigWith(undefined);

    expect(config.activity.eventTtlMonths).toBe(24);
    expect(ttlWarns(warnSpy)).toHaveLength(0);
  });

  it("accepts the range endpoints 12 and 24", async () => {
    for (const raw of ["12", "24"]) {
      warnSpy.mockClear();
      const config = await loadConfigWith(raw);

      expect(config.activity.eventTtlMonths).toBe(Number(raw));
      expect(ttlWarns(warnSpy)).toHaveLength(0);
    }
  });

  it.each(["abc", "11", "25", "13.5"])(
    "falls back to 24 and warns for invalid value %s",
    async (raw) => {
      const config = await loadConfigWith(raw);

      expect(config.activity.eventTtlMonths).toBe(24);
      expect(ttlWarns(warnSpy)).toHaveLength(1);
    },
  );
});
