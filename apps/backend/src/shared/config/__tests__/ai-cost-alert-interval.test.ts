/**
 * @file apps/backend/src/shared/config/__tests__/ai-cost-alert-interval.test.ts
 * @description Unit tests for `AI_COST_ALERT_INTERVAL_MS` →
 *   `config.ai.costAlertIntervalMs` (Epic 34 / Story 34-10): default 300000
 *   when unset, clamped to >= 60000, invalid falls back to the default,
 *   explicit values honoured.
 */
import { describe, it, expect, afterEach } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL = process.env.AI_COST_ALERT_INTERVAL_MS;

async function loadConfigWith(raw: string | undefined) {
  const { vi } = await import("vitest");
  vi.resetModules();
  if (raw === undefined) {
    delete process.env.AI_COST_ALERT_INTERVAL_MS;
  } else {
    process.env.AI_COST_ALERT_INTERVAL_MS = raw;
  }
  const { config } = await import("../index.js");
  return config;
}

describe("config.ai.costAlertIntervalMs (Story 34-10)", () => {
  afterEach(async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    if (ORIGINAL === undefined) {
      delete process.env.AI_COST_ALERT_INTERVAL_MS;
    } else {
      process.env.AI_COST_ALERT_INTERVAL_MS = ORIGINAL;
    }
  });

  it("defaults to 300000 when unset", async () => {
    expect((await loadConfigWith(undefined)).ai.costAlertIntervalMs).toBe(300000);
  });

  it("clamps values below 60000 up to 60000", async () => {
    expect((await loadConfigWith("1000")).ai.costAlertIntervalMs).toBe(60000);
    expect((await loadConfigWith("-5")).ai.costAlertIntervalMs).toBe(60000);
  });

  it("honours an explicit value at or above the floor", async () => {
    expect((await loadConfigWith("120000")).ai.costAlertIntervalMs).toBe(120000);
  });

  it("falls back to 300000 for a non-integer value", async () => {
    expect((await loadConfigWith("abc")).ai.costAlertIntervalMs).toBe(300000);
  });
});
