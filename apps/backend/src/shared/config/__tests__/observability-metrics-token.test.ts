/**
 * Unit tests for `config.observability.metricsToken` (Epic 33 / Story 33-4):
 * `METRICS_TOKEN` has no default — unset/empty/whitespace maps to null (the
 * `/metrics` surface stays dark, 404); a non-empty value is trimmed.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_METRICS_TOKEN = process.env.METRICS_TOKEN;

async function loadConfigWith(value: string | undefined) {
  vi.resetModules();
  if (value === undefined) {
    delete process.env.METRICS_TOKEN;
  } else {
    process.env.METRICS_TOKEN = value;
  }
  const { config } = await import("../../config/index.js");
  return config;
}

describe("config.observability.metricsToken (Story 33-4)", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.resetModules();
    if (ORIGINAL_METRICS_TOKEN === undefined) {
      delete process.env.METRICS_TOKEN;
    } else {
      process.env.METRICS_TOKEN = ORIGINAL_METRICS_TOKEN;
    }
  });

  it("is null when METRICS_TOKEN is unset (no default secret)", async () => {
    const config = await loadConfigWith(undefined);

    expect(config.observability.metricsToken).toBeNull();
  });

  it.each(["", "   ", "\t"])("is null for blank METRICS_TOKEN=%j", async (value) => {
    const config = await loadConfigWith(value);

    expect(config.observability.metricsToken).toBeNull();
  });

  it("returns the trimmed token when set", async () => {
    const config = await loadConfigWith("  operator-token-value  ");

    expect(config.observability.metricsToken).toBe("operator-token-value");
  });
});
