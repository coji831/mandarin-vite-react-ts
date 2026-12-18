/**
 * @file apps/backend/src/modules/ai/__tests__/ai-call-retention-config.test.ts
 * @description Unit tests for `AI_CALL_RETENTION_INTERVAL_MS` →
 *   `config.ai.callRetentionIntervalMs` (Epic 34 / Story 34-11): default
 *   86400000 when unset, clamped to >= 60000, invalid falls back to the
 *   default, explicit values honoured.
 */
import { describe, it, expect, afterEach } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL = process.env.AI_CALL_RETENTION_INTERVAL_MS;

async function loadConfigWith(raw: string | undefined) {
  const { vi } = await import("vitest");
  vi.resetModules();
  if (raw === undefined) {
    delete process.env.AI_CALL_RETENTION_INTERVAL_MS;
  } else {
    process.env.AI_CALL_RETENTION_INTERVAL_MS = raw;
  }
  const { config } = await import("../../../shared/config/index.js");
  return config;
}

describe("config.ai.callRetentionIntervalMs (Story 34-11)", () => {
  afterEach(async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    if (ORIGINAL === undefined) {
      delete process.env.AI_CALL_RETENTION_INTERVAL_MS;
    } else {
      process.env.AI_CALL_RETENTION_INTERVAL_MS = ORIGINAL;
    }
  });

  it("defaults to 86400000 (daily) when unset", async () => {
    expect((await loadConfigWith(undefined)).ai.callRetentionIntervalMs).toBe(86_400_000);
  });

  it("clamps values below 60000 up to 60000", async () => {
    expect((await loadConfigWith("1000")).ai.callRetentionIntervalMs).toBe(60_000);
  });

  it("honours an explicit value at or above the floor", async () => {
    expect((await loadConfigWith("120000")).ai.callRetentionIntervalMs).toBe(120_000);
  });

  it("falls back to 86400000 for a non-integer value", async () => {
    expect((await loadConfigWith("abc")).ai.callRetentionIntervalMs).toBe(86_400_000);
  });
});
