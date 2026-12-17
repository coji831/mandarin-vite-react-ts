/**
 * Unit tests for `config.observability.accessLogEnabled` (Epic 33 / Story 33-2):
 * `ACCESS_LOG_ENABLED` defaults to true; only `"false"` (case-insensitive,
 * trimmed) disables the access log.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_ACCESS_LOG_ENABLED = process.env.ACCESS_LOG_ENABLED;

async function loadConfigWith(value: string | undefined) {
  vi.resetModules();
  if (value === undefined) {
    delete process.env.ACCESS_LOG_ENABLED;
  } else {
    process.env.ACCESS_LOG_ENABLED = value;
  }
  const { config } = await import("../../config/index.js");
  return config;
}

describe("config.observability.accessLogEnabled (Story 33-2)", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.resetModules();
    if (ORIGINAL_ACCESS_LOG_ENABLED === undefined) {
      delete process.env.ACCESS_LOG_ENABLED;
    } else {
      process.env.ACCESS_LOG_ENABLED = ORIGINAL_ACCESS_LOG_ENABLED;
    }
  });

  it("defaults to true when ACCESS_LOG_ENABLED is unset", async () => {
    const config = await loadConfigWith(undefined);

    expect(config.observability.accessLogEnabled).toBe(true);
  });

  it("is true for an empty value", async () => {
    const config = await loadConfigWith("");

    expect(config.observability.accessLogEnabled).toBe(true);
  });

  it.each(["false", "FALSE", " false ", "False"])(
    "disables the access log for ACCESS_LOG_ENABLED=%s",
    async (value) => {
      const config = await loadConfigWith(value);

      expect(config.observability.accessLogEnabled).toBe(false);
    },
  );

  it.each(["true", "TRUE", "1", "0", "no"])(
    "keeps the access log enabled for ACCESS_LOG_ENABLED=%s",
    async (value) => {
      const config = await loadConfigWith(value);

      expect(config.observability.accessLogEnabled).toBe(true);
    },
  );
});
