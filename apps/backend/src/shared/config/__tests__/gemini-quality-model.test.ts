/**
 * @file apps/backend/src/shared/config/__tests__/gemini-quality-model.test.ts
 * @description Unit tests for `GEMINI_QUALITY_MODEL` → `config.gemini.qualityModel`
 *   (Epic 34 / Story 34-4): default `models/gemini-3.1-flash-lite` when unset, env
 *   override honoured.
 */
import { describe, it, expect, afterEach } from "vitest";

process.env.DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/test";
process.env.REDIS_URL = process.env.REDIS_URL || "rediss://default:test@localhost:6379";

const ORIGINAL_QUALITY_MODEL = process.env.GEMINI_QUALITY_MODEL;

async function loadConfigWith(raw: string | undefined) {
  const { vi } = await import("vitest");
  vi.resetModules();
  if (raw === undefined) {
    delete process.env.GEMINI_QUALITY_MODEL;
  } else {
    process.env.GEMINI_QUALITY_MODEL = raw;
  }
  const { config } = await import("../index.js");
  return config;
}

describe("config.gemini.qualityModel (Story 34-4)", () => {
  afterEach(async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    if (ORIGINAL_QUALITY_MODEL === undefined) {
      delete process.env.GEMINI_QUALITY_MODEL;
    } else {
      process.env.GEMINI_QUALITY_MODEL = ORIGINAL_QUALITY_MODEL;
    }
  });

  it("defaults to models/gemini-3.1-flash-lite when GEMINI_QUALITY_MODEL is unset", async () => {
    const config = await loadConfigWith(undefined);
    expect(config.gemini.qualityModel).toBe("models/gemini-3.1-flash-lite");
  });

  it("honours an explicit GEMINI_QUALITY_MODEL override", async () => {
    const config = await loadConfigWith("models/custom-quality");
    expect(config.gemini.qualityModel).toBe("models/custom-quality");
  });

  it("keeps the workhorse model default unchanged", async () => {
    const config = await loadConfigWith(undefined);
    expect(config.gemini.model).toBe("models/gemini-3.1-flash-lite");
  });
});
