/**
 * @file apps/backend/src/shared/config/__tests__/root-env-loading.test.ts
 * @description Unit runs never read the root `.env.local`; only the integration config does.
 *   `dotenv` is mocked, so no env file is read here.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const loadEnvFile = vi.hoisted(() => vi.fn());
vi.mock("dotenv", () => ({ default: { config: loadEnvFile } }));

describe("root env loading under Vitest", () => {
  beforeEach(() => {
    vi.resetModules();
    loadEnvFile.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is skipped by the test setup and the config loader in a unit run", async () => {
    await import("../../../../tests/setup.js");
    await import("../index.js");

    expect(loadEnvFile).not.toHaveBeenCalled();
  });

  it("happens once, in the test setup, when the integration flag is set", async () => {
    vi.stubEnv("LOAD_ROOT_ENV", "true");

    await import("../../../../tests/setup.js");
    await import("../index.js");

    expect(loadEnvFile).toHaveBeenCalledTimes(1);
  });
});
